import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const UTC_ISO_8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 500;

export class ProductWriteDto {
  @ApiProperty({ example: '<accessToken>', description: 'Token de sesión.' })
  @IsString()
  @IsNotEmpty()
  token!: string;

  @ApiProperty({ example: '012345678905', pattern: '^\\d{12}$' })
  @Transform(trimString)
  @IsString()
  @Matches(/^\d{12}$/)
  upcCode!: string;

  @ApiProperty({ example: 'Producto de ejemplo', maxLength: PRODUCT_DESCRIPTION_MAX_LENGTH })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PRODUCT_DESCRIPTION_MAX_LENGTH)
  upcDescription!: string;

  @ApiProperty({ example: 'BEV', maxLength: 32 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  categoryCode!: string;

  @ApiProperty({ example: 'WATER', maxLength: 32 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  subCategoryCode!: string;

  @ApiProperty({ example: '2026-01-15T14:30:00Z' })
  @IsDateString({ strict: true })
  @Matches(UTC_ISO_8601, {
    message: 'dateAdded debe ser una fecha UTC ISO 8601 terminada en Z.',
  })
  dateAdded!: string;

  @ApiProperty({ example: '2026-01-15T14:30:00Z' })
  @IsDateString({ strict: true })
  @Matches(UTC_ISO_8601, {
    message: 'updatedDate debe ser una fecha UTC ISO 8601 terminada en Z.',
  })
  updatedDate!: string;

  @ApiPropertyOptional({ example: 'admin@prueba.local', maxLength: 120 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(120)
  addedBy?: string | null;

  @ApiPropertyOptional({ example: 'admin@prueba.local', maxLength: 120 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(120)
  modifiedBy?: string | null;
}
