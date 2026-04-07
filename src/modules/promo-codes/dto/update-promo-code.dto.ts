import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min, Max, IsDateString } from 'class-validator';

export class UpdatePromoCodeDto {
  @ApiPropertyOptional({
    example: 30,
    description: 'New discount percentage (1–100)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  discount?: number;

  @ApiPropertyOptional({ example: 100, description: 'New activation limit' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  activationLimit?: number;

  @ApiPropertyOptional({
    example: '2027-01-01T00:00:00.000Z',
    description: 'New expiration date (must be in the future)',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
