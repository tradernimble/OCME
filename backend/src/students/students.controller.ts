import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { Roles } from '../common/auth.js';
import { StudentsService } from './students.service.js';
import {
  AssignFeesDto,
  BulkAssignFeesDto,
  CreateStudentDto,
  ImportStudentsDto,
  ListStudentsQuery,
} from './dto.js';

@Controller('students')
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  @Get()
  async list(@Query() query: ListStudentsQuery) {
    return { students: await this.students.list(query) };
  }

  @Post()
  async create(@Body() dto: CreateStudentDto) {
    return { student: await this.students.create(dto) };
  }

  @Post('import')
  @Roles('admin')
  async import(@Body() dto: ImportStudentsDto) {
    return this.students.importCsv(dto.csv);
  }

  @Post('assign-fees-bulk')
  @Roles('admin')
  async bulkAssign(@Body() dto: BulkAssignFeesDto) {
    return this.students.bulkAssignFees(dto);
  }

  @Get(':id')
  async get(@Param('id', ParseUUIDPipe) id: string) {
    return this.students.get(id);
  }

  @Post(':id/assign-fees')
  async assignFees(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AssignFeesDto) {
    return { dues: await this.students.assignFees(id, dto) };
  }
}
