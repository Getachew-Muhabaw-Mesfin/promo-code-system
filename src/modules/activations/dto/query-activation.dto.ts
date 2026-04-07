import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEmail, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class QueryActivationDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by email' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: 'Filter by promo code ID' })
  @IsOptional()
  @IsString()
  promoCodeId?: string;
}
