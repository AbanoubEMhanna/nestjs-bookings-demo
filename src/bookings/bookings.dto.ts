import { ApiProperty, ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger';
import { BookingStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsRFC3339, IsString, Length, Max, Min, ValidateIf } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({ example: 'Room A' })
  @IsString()
  @Length(1, 80)
  room: string;

  @ApiProperty({ example: 'Sara Ali' })
  @IsString()
  @Length(1, 120)
  customerName: string;

  @ApiProperty({ example: '2026-12-20T10:00:00Z' })
  @IsRFC3339()
  startsAt: string;

  @ApiProperty({ example: '2026-12-20T11:00:00Z' })
  @IsRFC3339()
  endsAt: string;
}

// A field may be left out, but null is refused: none of these columns can be empty.
export class UpdateBookingDto extends PartialType(PickType(CreateBookingDto, ['startsAt', 'endsAt'] as const), {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({ enum: BookingStatus })
  @ValidateIf((dto) => dto.status !== undefined)
  @IsEnum(BookingStatus)
  status?: BookingStatus;
}

export class ListBookingsDto {
  @ApiPropertyOptional({ example: 'Room A' })
  @IsOptional()
  @IsString()
  room?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}

export class BookingDto extends CreateBookingDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: BookingStatus })
  status: BookingStatus;

  @ApiProperty({ example: '2026-12-18T09:30:00Z' })
  createdAt: string;
}

export class BookingPageDto {
  @ApiProperty({ type: [BookingDto] })
  data: BookingDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;
}
