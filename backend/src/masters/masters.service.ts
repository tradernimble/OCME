import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Branch, FeeHead, FeeStructure, FeeStructureLine } from '../entities/index.js';
import type { CreateBranchDto, CreateFeeHeadDto, CreateFeeStructureDto, UpdateFeeHeadDto } from './dto.js';

@Injectable()
export class MastersService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  listBranches() {
    return this.ds.getRepository(Branch).find({ order: { name: 'ASC' } });
  }

  async createBranch(dto: CreateBranchDto) {
    const repo = this.ds.getRepository(Branch);
    return repo.save(repo.create({ code: dto.code.toUpperCase(), name: dto.name, active: true }));
  }

  listFeeHeads() {
    return this.ds.getRepository(FeeHead).find({ order: { priority: 'ASC', name: 'ASC' } });
  }

  async createFeeHead(dto: CreateFeeHeadDto) {
    const repo = this.ds.getRepository(FeeHead);
    return repo.save(
      repo.create({
        code: dto.code.toUpperCase(),
        name: dto.name,
        priority: dto.priority ?? 100,
        active: dto.active ?? true,
      }),
    );
  }

  async updateFeeHead(id: string, dto: UpdateFeeHeadDto) {
    const repo = this.ds.getRepository(FeeHead);
    const head = await repo.findOne({ where: { id } });
    if (!head) throw new NotFoundException('Fee head not found');
    if (dto.name !== undefined) head.name = dto.name;
    if (dto.priority !== undefined) head.priority = dto.priority;
    if (dto.active !== undefined) head.active = dto.active;
    return repo.save(head);
  }

  listFeeStructures() {
    return this.ds.getRepository(FeeStructure).find({
      relations: { branch: true, lines: { feeHead: true } },
      order: { academicYear: 'DESC', createdAt: 'DESC' },
    });
  }

  async createFeeStructure(dto: CreateFeeStructureDto) {
    return this.ds.transaction(async (manager) => {
      const fsRepo = manager.getRepository(FeeStructure);
      const lineRepo = manager.getRepository(FeeStructureLine);

      const existing = await fsRepo.findOne({
        where: {
          branchId: dto.branchId,
          academicYear: dto.academicYear,
          admissionType: dto.admissionType ?? 'Fresh',
        },
      });
      if (existing) throw new BadRequestException('A structure already exists for this branch and year');

      const structure = await fsRepo.save(
        fsRepo.create({
          branchId: dto.branchId,
          academicYear: dto.academicYear,
          admissionType: dto.admissionType ?? 'Fresh',
          active: true,
        }),
      );

      for (const line of dto.lines) {
        await lineRepo.save(
          lineRepo.create({
            feeStructureId: structure.id,
            feeHeadId: line.feeHeadId,
            amountPaise: line.amountPaise,
          }),
        );
      }

      return fsRepo.findOneOrFail({
        where: { id: structure.id },
        relations: { branch: true, lines: { feeHead: true } },
      });
    });
  }
}
