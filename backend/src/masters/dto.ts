import { ArrayMinSize, IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBranchDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;
}

export class CreateFeeHeadDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsInt()
  priority?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateFeeHeadDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsInt()
  priority?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class FeeStructureLineDto {
  @IsUUID()
  feeHeadId!: string;

  @IsInt()
  @Min(1)
  amountPaise!: number;
}

export class CreateFeeStructureDto {
  @IsUUID()
  branchId!: string;

  @IsString()
  @IsNotEmpty()
  academicYear!: string;

  @IsOptional()
  @IsString()
  admissionType?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => FeeStructureLineDto)
  lines!: FeeStructureLineDto[];
}
