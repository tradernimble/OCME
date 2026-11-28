import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class ListPaymentsQuery {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;
}

export class CreatePaymentDto {
  @IsUUID()
  studentId!: string;

  @IsInt()
  @Min(1)
  amountPaise!: number;
}

export class VerifyPaymentDto {
  @IsUUID()
  paymentId!: string;

  @IsString()
  @IsNotEmpty()
  razorpayOrderId!: string;

  @IsString()
  @IsNotEmpty()
  razorpayPaymentId!: string;

  @IsOptional()
  @IsString()
  razorpaySignature?: string;

  @IsOptional()
  @IsBoolean()
  demo?: boolean;
}
