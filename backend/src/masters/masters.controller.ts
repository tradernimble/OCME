import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { Roles } from '../common/auth.js';
import { MastersService } from './masters.service.js';
import { CreateBranchDto, CreateFeeHeadDto, CreateFeeStructureDto, UpdateFeeHeadDto } from './dto.js';

@Controller()
export class MastersController {
  constructor(private readonly masters: MastersService) {}

  @Get('branches')
  listBranches() {
    return this.masters.listBranches().then((branches) => ({ branches }));
  }

  @Roles('admin')
  @Post('branches')
  createBranch(@Body() dto: CreateBranchDto) {
    return this.masters.createBranch(dto).then((branch) => ({ branch }));
  }

  @Get('fee-heads')
  listFeeHeads() {
    return this.masters.listFeeHeads().then((feeHeads) => ({ feeHeads }));
  }

  @Roles('admin')
  @Post('fee-heads')
  createFeeHead(@Body() dto: CreateFeeHeadDto) {
    return this.masters.createFeeHead(dto).then((feeHead) => ({ feeHead }));
  }

  @Roles('admin')
  @Patch('fee-heads/:id')
  updateFeeHead(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFeeHeadDto) {
    return this.masters.updateFeeHead(id, dto).then((feeHead) => ({ feeHead }));
  }

  @Get('fee-structures')
  listFeeStructures() {
    return this.masters.listFeeStructures().then((feeStructures) => ({ feeStructures }));
  }

  @Roles('admin')
  @Post('fee-structures')
  createFeeStructure(@Body() dto: CreateFeeStructureDto) {
    return this.masters.createFeeStructure(dto).then((feeStructure) => ({ feeStructure }));
  }
}
