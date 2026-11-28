import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './data-source.js';
import { Branch, FeeHead, FeeStructure, FeeStructureLine, Student, StudentFeeDue, User } from '../entities/index.js';

const YEAR = '2026-27';
const TYPE = 'Fresh';

async function upsertUser(ds: DataSource, email: string, name: string, password: string, role: 'admin' | 'cashier') {
  const repo = ds.getRepository(User);
  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await repo.findOne({ where: { email } });
  await repo.save(repo.merge(existing ?? repo.create({ email }), { name, passwordHash, role, active: true }));
}

async function main() {
  const url = process.env.DATABASE_URL ?? 'sqlite:../data/ocme.sqlite';
  const ds = new DataSource(buildDataSourceOptions(url));
  await ds.initialize();

  await upsertUser(ds, 'admin@ocme.local', 'OCME Admin', 'admin123', 'admin');
  await upsertUser(ds, 'cashier@ocme.local', 'Fee Cashier', 'cashier123', 'cashier');

  const branchRepo = ds.getRepository(Branch);
  const branchDefs = [
    { code: 'MINING', name: 'MINING ENGG' },
    { code: 'MECH', name: 'MECHANICAL' },
  ];
  const branches: Branch[] = [];
  for (const def of branchDefs) {
    const existing = await branchRepo.findOne({ where: { code: def.code } });
    branches.push(await branchRepo.save(branchRepo.merge(existing ?? branchRepo.create(def), { ...def, active: true })));
  }
  const [mining, mech] = branches;

  const headRepo = ds.getRepository(FeeHead);
  const headDefs = [
    { code: 'TUITION', name: 'Tuition Fees', priority: 1, paise: 300000 },
    { code: 'DEV', name: 'Development Fees', priority: 2, paise: 100000 },
    { code: 'SPORTS', name: 'Sports Community', priority: 3, paise: 50000 },
    { code: 'CAUTION', name: 'Caution Deposit', priority: 4, paise: 50000 },
  ];
  const heads: { head: FeeHead; paise: number }[] = [];
  for (const def of headDefs) {
    const existing = await headRepo.findOne({ where: { code: def.code } });
    const head = await headRepo.save(
      headRepo.merge(existing ?? headRepo.create({ code: def.code }), {
        name: def.name,
        priority: def.priority,
        active: true,
      }),
    );
    heads.push({ head, paise: def.paise });
  }

  // INR 5000 total per branch: 3000 + 1000 + 500 + 500
  const fsRepo = ds.getRepository(FeeStructure);
  const lineRepo = ds.getRepository(FeeStructureLine);
  for (const branch of [mining, mech]) {
    let structure = await fsRepo.findOne({ where: { branchId: branch.id, academicYear: YEAR, admissionType: TYPE } });
    if (!structure) {
      structure = await fsRepo.save(
        fsRepo.create({ branchId: branch.id, academicYear: YEAR, admissionType: TYPE, active: true }),
      );
    }
    await lineRepo.delete({ feeStructureId: structure.id });
    for (const { head, paise } of heads) {
      await lineRepo.save(lineRepo.create({ feeStructureId: structure.id, feeHeadId: head.id, amountPaise: paise }));
    }
  }

  const studentRepo = ds.getRepository(Student);
  const dueRepo = ds.getRepository(StudentFeeDue);
  const sampleStudents = [
    { barcode: '26F0009795', name: 'Abhigyan Sethy', fatherName: 'Ramesh Sethy', gender: 'Male', dob: '2010-07-10', bloodGroup: 'B+', branchId: mining.id, category: 'GEN', address: 'AT/PO- Keonjhar' },
    { barcode: '26F0009801', name: 'Aditi Padhi', fatherName: 'Suresh Padhi', gender: 'Female', dob: '2006-11-13', bloodGroup: 'O+', branchId: mining.id, category: 'GEN', address: 'AT/PO- Barbil' },
    { barcode: '26F0048272', name: 'Pami Naik', fatherName: 'Padmakesharpur', gender: 'Female', dob: '2008-05-12', bloodGroup: 'B+', branchId: mech.id, category: 'ST', address: 'Nahabeda, Jhumpura, Keonjhar' },
    { barcode: '26L0001122', name: 'Baibhab Telenga', fatherName: 'D. Telenga', gender: 'Male', dob: '2008-04-10', bloodGroup: 'O+', branchId: mining.id, category: 'SC', address: 'AT/PO- Joda', notes: 'Mig' },
    { barcode: '26F0009910', name: 'Biswajit Mohanta', fatherName: 'K. Mohanta', gender: 'Male', dob: '2008-07-23', bloodGroup: 'B+', branchId: mech.id, category: 'GEN', address: 'AT/PO- Champua', notes: 'Mig' },
  ];

  for (const row of sampleStudents) {
    const existing = await studentRepo.findOne({ where: { barcode: row.barcode } });
    const student = await studentRepo.save(
      studentRepo.merge(existing ?? studentRepo.create({ barcode: row.barcode }), { ...row, status: 'allotted' }),
    );

    const structure = await fsRepo.findOne({
      where: { branchId: student.branchId, academicYear: YEAR, admissionType: TYPE },
      relations: { lines: true },
    });
    if (!structure) continue;

    await dueRepo.delete({ studentId: student.id });
    await dueRepo.save(
      structure.lines.map((line) =>
        dueRepo.create({
          studentId: student.id,
          feeHeadId: line.feeHeadId,
          duePaise: line.amountPaise,
          outstandingPaise: line.amountPaise,
        }),
      ),
    );
  }

  console.log('Seed complete.');
  console.log('  admin@ocme.local / admin123');
  console.log('  cashier@ocme.local / cashier123');
  await ds.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
