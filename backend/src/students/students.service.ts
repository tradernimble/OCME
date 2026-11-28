import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import Papa from 'papaparse';
import { DataSource } from 'typeorm';
import { Branch, FeeStructure, Payment, Student, StudentFeeDue } from '../entities/index.js';
import { sumOutstanding } from '../common/money.js';
import type { CreateStudentDto, AssignFeesDto, BulkAssignFeesDto, ListStudentsQuery } from './dto.js';

const DEFAULT_YEAR = '2026-27';
const DEFAULT_TYPE = 'Fresh';

type StudentFields = Omit<CreateStudentDto, 'barcode'> & { barcode: string };

@Injectable()
export class StudentsService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async list(query: ListStudentsQuery) {
    const qb = this.ds
      .getRepository(Student)
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.branch', 'branch')
      .leftJoinAndSelect('s.dues', 'dues')
      .orderBy('s.name', 'ASC');

    if (query.q?.trim()) {
      qb.andWhere('(LOWER(s.name) LIKE :q OR LOWER(s.barcode) LIKE :q OR LOWER(s.fatherName) LIKE :q)', {
        q: `%${query.q.trim().toLowerCase()}%`,
      });
    }
    if (query.branchId) qb.andWhere('s.branchId = :branchId', { branchId: query.branchId });

    const students = await qb.getMany();
    return students.map((s) => ({ ...s, outstandingPaise: sumOutstanding(s.dues) }));
  }

  async get(id: string) {
    const student = await this.ds.getRepository(Student).findOne({
      where: { id },
      relations: { branch: true, dues: { feeHead: true } },
    });
    if (!student) throw new NotFoundException('Student not found');

    const payments = await this.ds.getRepository(Payment).find({
      where: { studentId: id },
      relations: { allocations: { feeHead: true } },
      order: { createdAt: 'DESC' },
    });

    return { student, payments, outstandingPaise: sumOutstanding(student.dues) };
  }

  async create(dto: CreateStudentDto) {
    const repo = this.ds.getRepository(Student);
    const existing = await repo.findOne({ where: { barcode: dto.barcode.trim().toUpperCase() } });
    if (existing) throw new ConflictException('A student with this barcode already exists');
    return repo.save(repo.create({ ...toStudentFields({ ...dto, barcode: dto.barcode }), status: 'allotted' }));
  }

  /** Upserts students from a SAMS-style CSV. Barcode is the natural key. */
  async importCsv(csv: string) {
    const parsed = Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: true });
    if (parsed.errors.length) {
      throw new BadRequestException(`Invalid CSV: ${parsed.errors[0].message}`);
    }

    const branches = await this.ds.getRepository(Branch).find();
    const byKey = new Map<string, Branch>();
    for (const b of branches) {
      byKey.set(b.code.toUpperCase(), b);
      byKey.set(b.name.toUpperCase(), b);
    }

    const repo = this.ds.getRepository(Student);
    let created = 0;
    let updated = 0;
    const errors: string[] = [];

    for (const [index, row] of parsed.data.entries()) {
      const line = index + 2;
      const barcode = pick(row, ['barcode', 'barcode number', 'barcode_number']);
      const name = pick(row, ['name', 'applicant name', 'applicant_name']);
      const branchRaw = pick(row, ['branch', 'branch name', 'branch_name', 'branch_code']);

      if (!barcode || !name || !branchRaw) {
        errors.push(`Row ${line}: missing barcode, name or branch`);
        continue;
      }

      const branch = byKey.get(branchRaw.toUpperCase());
      if (!branch) {
        errors.push(`Row ${line}: unknown branch "${branchRaw}"`);
        continue;
      }

      const fields = toStudentFields({
        barcode,
        name,
        branchId: branch.id,
        fatherName: pick(row, ['father name', 'father_name', 'father']) || null,
        gender: pick(row, ['gender']) || null,
        dob: pick(row, ['dob', 'date of birth']) || null,
        category: pick(row, ['category', 'domicile/category']) || null,
        bloodGroup: pick(row, ['blood group', 'blood_group']) || null,
        address: pick(row, ['address']) || null,
        notes: pick(row, ['notes', 'mig', 'migration']) || null,
      });

      const existing = await repo.findOne({ where: { barcode: fields.barcode } });
      if (existing) {
        await repo.save(repo.merge(existing, { ...fields, status: 'allotted' }));
        updated += 1;
      } else {
        await repo.save(repo.create({ ...fields, status: 'allotted' }));
        created += 1;
      }
    }

    return { created, updated, errors };
  }

  async assignFees(id: string, dto: AssignFeesDto) {
    const student = await this.ds.getRepository(Student).findOne({ where: { id } });
    if (!student) throw new NotFoundException('Student not found');

    const structure = await this.findStructure(student.branchId, dto.academicYear, dto.admissionType);
    const dueRepo = this.ds.getRepository(StudentFeeDue);
    const existing = await dueRepo.find({ where: { studentId: id } });

    if (existing.length && !dto.replace) {
      throw new ConflictException('Fees already assigned. Pass replace=true to reset.');
    }
    if (existing.length) await dueRepo.remove(existing);

    return dueRepo.save(buildDues(id, structure));
  }

  async bulkAssignFees(dto: BulkAssignFeesDto) {
    const year = dto.academicYear ?? DEFAULT_YEAR;
    const type = dto.admissionType ?? DEFAULT_TYPE;
    const onlyWithoutDues = dto.onlyWithoutDues ?? true;

    const structures = await this.ds.getRepository(FeeStructure).find({
      where: { academicYear: year, admissionType: type, active: true },
      relations: { lines: true },
    });
    const byBranch = new Map(structures.map((s) => [s.branchId, s]));

    const students = await this.ds.getRepository(Student).find({ relations: { dues: true } });
    const dueRepo = this.ds.getRepository(StudentFeeDue);

    let assigned = 0;
    let skipped = 0;
    for (const student of students) {
      const structure = byBranch.get(student.branchId);
      if (!structure?.lines?.length || (onlyWithoutDues && student.dues?.length)) {
        skipped += 1;
        continue;
      }
      if (student.dues?.length) await dueRepo.remove(student.dues);
      await dueRepo.save(buildDues(student.id, structure));
      assigned += 1;
    }

    return { assigned, skipped };
  }

  private async findStructure(branchId: string, academicYear = DEFAULT_YEAR, admissionType = DEFAULT_TYPE) {
    const structure = await this.ds.getRepository(FeeStructure).findOne({
      where: { branchId, academicYear, admissionType, active: true },
      relations: { lines: true },
    });
    if (!structure?.lines?.length) {
      throw new BadRequestException('No fee structure found for this branch and year');
    }
    return structure;
  }
}

function buildDues(studentId: string, structure: FeeStructure) {
  return structure.lines.map((line) =>
    Object.assign(new StudentFeeDue(), {
      studentId,
      feeHeadId: line.feeHeadId,
      duePaise: line.amountPaise,
      outstandingPaise: line.amountPaise,
    }),
  );
}

function toStudentFields(input: StudentFields) {
  return {
    barcode: input.barcode.trim().toUpperCase(),
    name: input.name,
    branchId: input.branchId,
    fatherName: input.fatherName ?? null,
    gender: input.gender ?? null,
    dob: input.dob ?? null,
    category: input.category ?? null,
    bloodGroup: input.bloodGroup ?? null,
    address: input.address ?? null,
    notes: input.notes ?? null,
  };
}

function pick(row: Record<string, string>, keys: string[]): string {
  for (const key of keys) {
    const entry = Object.entries(row).find(([k]) => k.trim().toLowerCase() === key);
    const value = entry?.[1]?.trim();
    if (value) return value;
  }
  return '';
}
