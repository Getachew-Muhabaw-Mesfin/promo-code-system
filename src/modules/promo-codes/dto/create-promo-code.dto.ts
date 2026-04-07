import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsInt,
  IsDateString,
  Min,
  Max,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreatePromoCodeDto {
  @ApiProperty({
    description: 'Unique promo code (alphanumeric, uppercase)',
    example: 'SUMMER25',
    minLength: 3,
    maxLength: 20,
  })
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  @Matches(/^[A-Z0-9_-]+$/, {
    message:
      'code must contain only uppercase letters, digits, hyphens, or underscores',
  })
  code!: string;

  @ApiProperty({
    description: 'Discount percentage (1–100)',
    example: 25,
    minimum: 1,
    maximum: 100,
  })
  @IsInt()
  @Min(1)
  @Max(100)
  discount!: number;

  @ApiProperty({
    description: 'Maximum number of activations allowed',
    example: 50,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  activationLimit!: number;

  @ApiProperty({
    description: 'Expiration date (ISO 8601)',
    example: '2026-12-31T23:59:59.000Z',
  })
  @IsDateString()
  expiresAt!: string;
}
