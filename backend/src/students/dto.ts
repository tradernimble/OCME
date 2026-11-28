import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class ListStudentsQuery {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;
}

export class CreateStudentDto {
  @IsString()
  @IsNotEmpty()
  barcode!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  fatherName?: string | null;

  @IsOptional()
  @IsString()
  gender?: string | null;

  @IsOptional()
  @IsString()
  dob?: string | null;

  @IsUUID()
  branchId!: string;

  @IsOptional()
  @IsString()
  category?: string | null;

  @IsOptional()
  @IsString()
  bloodGroup?: string | null;

  @IsOptional()
  @IsString()
  address?: string | null;

  @IsOptional()
  @IsString()
  notes?: string | null;
}

export class ImportStudentsDto {
  /** Raw CSV text (header row required) */
  @IsString()
  @IsNotEmpty()
  csv!: string;
}

export class AssignFeesDto {
  @IsOptional()
  @IsString()
  academicYear?: string;

  @IsOptional()
  @IsString()
  admissionType?: string;

  @IsOptional()
  @IsBoolean()
  replace?: boolean;
}

export class BulkAssignFeesDto {
  @IsOptional()
  @IsString()
  academicYear?: string;

  @IsOptional()
  @IsString()
  admissionType?: string;

  @IsOptional()
  @IsBoolean()
  onlyWithoutDues?: boolean;
}
