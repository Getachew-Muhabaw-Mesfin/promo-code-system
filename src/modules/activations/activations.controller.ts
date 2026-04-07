import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { ActivationsService } from './activations.service';
import { ActivatePromoCodeDto } from './dto/activate-promo-code.dto';
import { QueryActivationDto } from './dto/query-activation.dto';
import { ActivationEntity } from './entities/activation.entity';

@ApiTags('activations')
@Controller('activations')
export class ActivationsController {
  constructor(private readonly activationsService: ActivationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Activate a promo code for an email' })
  @ApiResponse({
    status: 201,
    description: 'Activation successful',
    type: ActivationEntity,
  })
  @ApiResponse({ status: 404, description: 'Promo code not found' })
  @ApiResponse({
    status: 409,
    description: 'Email already activated this code',
  })
  @ApiResponse({ status: 422, description: 'Code expired or limit reached' })
  activate(@Body() dto: ActivatePromoCodeDto) {
    return this.activationsService.activate(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all activations (paginated, filterable)' })
  @ApiResponse({ status: 200, description: 'Paginated list of activations' })
  findAll(@Query() query: QueryActivationDto) {
    return this.activationsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an activation by ID' })
  @ApiParam({ name: 'id', description: 'Activation UUID' })
  @ApiResponse({
    status: 200,
    description: 'Activation found',
    type: ActivationEntity,
  })
  @ApiResponse({ status: 404, description: 'Activation not found' })
  findOne(@Param('id') id: string) {
    return this.activationsService.findOne(id);
  }

  @Get('by-email/:email')
  @ApiOperation({ summary: 'Get all activations for a given email' })
  @ApiParam({ name: 'email', description: 'User email address' })
  @ApiResponse({
    status: 200,
    description: 'Paginated activations for this email',
  })
  findByEmail(
    @Param('email') email: string,
    @Query() query: QueryActivationDto,
  ) {
    return this.activationsService.findByEmail(email, query);
  }

  @Get('by-promo/:promoCodeId')
  @ApiOperation({ summary: 'Get all activations for a given promo code' })
  @ApiParam({ name: 'promoCodeId', description: 'Promo code UUID' })
  @ApiResponse({
    status: 200,
    description: 'Paginated activations for this promo code',
  })
  findByPromoCode(
    @Param('promoCodeId') promoCodeId: string,
    @Query() query: QueryActivationDto,
  ) {
    return this.activationsService.findByPromoCode(promoCodeId, query);
  }
}
