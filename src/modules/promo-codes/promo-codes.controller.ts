import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { PromoCodesService } from './promo-codes.service';
import { CreatePromoCodeDto } from './dto/create-promo-code.dto';
import { UpdatePromoCodeDto } from './dto/update-promo-code.dto';
import { QueryPromoCodeDto } from './dto/query-promo-code.dto';
import { PromoCodeEntity } from './entities/promo-code.entity';
@ApiTags('promo-codes')
@Controller('promo-codes')
export class PromoCodesController {
  constructor(private readonly promoCodesService: PromoCodesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new promo code' })
  @ApiResponse({
    status: 201,
    description: 'Promo code created',
    type: PromoCodeEntity,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error or expiry in the past',
  })
  @ApiResponse({ status: 409, description: 'Code already exists' })
  create(@Body() dto: CreatePromoCodeDto) {
    return this.promoCodesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all promo codes (paginated)' })
  @ApiResponse({ status: 200, description: 'Paginated list of promo codes' })
  findAll(@Query() query: QueryPromoCodeDto) {
    return this.promoCodesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a promo code by ID' })
  @ApiParam({ name: 'id', description: 'Promo code UUID' })
  @ApiResponse({
    status: 200,
    description: 'Promo code found',
    type: PromoCodeEntity,
  })
  @ApiResponse({ status: 404, description: 'Promo code not found' })
  findOne(@Param('id') id: string) {
    return this.promoCodesService.findOne(id);
  }

  @Get('code/:code')
  @ApiOperation({ summary: 'Get a promo code by its code string' })
  @ApiParam({
    name: 'code',
    description: 'The promo code string e.g. SUMMER25',
  })
  @ApiResponse({
    status: 200,
    description: 'Promo code found',
    type: PromoCodeEntity,
  })
  @ApiResponse({ status: 404, description: 'Promo code not found' })
  findByCode(@Param('code') code: string) {
    return this.promoCodesService.findByCode(code);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a promo code (discount, limit, expiry)' })
  @ApiParam({ name: 'id', description: 'Promo code UUID' })
  @ApiResponse({
    status: 200,
    description: 'Promo code updated',
    type: PromoCodeEntity,
  })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 404, description: 'Promo code not found' })
  update(@Param('id') id: string, @Body() dto: UpdatePromoCodeDto) {
    return this.promoCodesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a promo code by ID' })
  @ApiParam({ name: 'id', description: 'Promo code UUID' })
  @ApiResponse({ status: 200, description: 'Promo code deleted' })
  @ApiResponse({ status: 404, description: 'Promo code not found' })
  delete(@Param('id') id: string) {
    return this.promoCodesService.delete(id);
  }
}
