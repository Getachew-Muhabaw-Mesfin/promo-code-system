import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsBoolean, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class QueryPromoCodeDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by active status (not expired and not exhausted)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'boolean') return value;
    if (value === 'true') return true;
    if (value === 'false') return false;
    return undefined;
  })
  @IsBoolean()
  activeOnly?: boolean;

  @ApiPropertyOptional({ description: 'Search by code (partial match)' })
  @IsOptional()
  @IsString()
  search?: string;
}
