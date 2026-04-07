import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { CreatePromoCodeDto } from './dto/create-promo-code.dto';
import { UpdatePromoCodeDto } from './dto/update-promo-code.dto';
import { QueryPromoCodeDto } from './dto/query-promo-code.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginatedResult } from '../../common/dto/pagination.dto';
import { Prisma } from '../../generated/prisma/client';
import { PromoCodeEntity } from './entities/promo-code.entity';

@Injectable()
export class PromoCodesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * CREATE NEW PROMO CODE
   */
  async create(dto: CreatePromoCodeDto): Promise<PromoCodeEntity> {
    const expiresAt = new Date(dto.expiresAt);

    if (expiresAt <= new Date()) {
      throw new BadRequestException('Expiration date must be in the future');
    }

    const existing = await this.prisma.promoCode.findUnique({
      where: { code: dto.code },
    });

    if (existing) {
      throw new ConflictException(`Promo code "${dto.code}" already exists`);
    }

    const promo = await this.prisma.promoCode.create({
      data: {
        code: dto.code,
        discount: dto.discount,
        activationLimit: dto.activationLimit,
        expiresAt,
      },
      include: { _count: { select: { activations: true } } },
    });

    return new PromoCodeEntity(promo);
  }

  /**
   * GET ALL PROMO CODES WITH PAGINATION, SEARCH, AND ACTIVE FILTER
   */
  async findAll(
    query: QueryPromoCodeDto,
  ): Promise<PaginatedResult<PromoCodeEntity>> {
    const { page = 1, limit = 20, activeOnly, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.PromoCodeWhereInput = {};

    if (search) {
      where.code = { contains: search.toUpperCase(), mode: 'insensitive' };
    }

    if (activeOnly) {
      where.expiresAt = { gt: new Date() };
    }

    const [total, records] = await this.prisma.$transaction([
      this.prisma.promoCode.count({ where }),
      this.prisma.promoCode.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { activations: true } } },
      }),
    ]);

    let entities = records.map((r) => new PromoCodeEntity(r));

    if (activeOnly) {
      entities = entities.filter((e) => !e.isExhausted);
    }

    return {
      items: entities,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * FIND ONE PROMO CODE BY ID
   */
  async findOne(id: string): Promise<PromoCodeEntity> {
    const promo = await this.prisma.promoCode.findUnique({
      where: { id },
      include: { _count: { select: { activations: true } } },
    });

    if (!promo) {
      throw new NotFoundException(`Promo code with id "${id}" not found`);
    }

    return new PromoCodeEntity(promo);
  }

  /**
   * FIND ONE PROMO CODE BY CODE
   */
  async findByCode(code: string): Promise<PromoCodeEntity> {
    const promo = await this.prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
      include: { _count: { select: { activations: true } } },
    });

    if (!promo) {
      throw new NotFoundException(`Promo code "${code}" not found`);
    }

    return new PromoCodeEntity(promo);
  }

  /**
   * UPDATE PROMO CODE
   */
  async update(id: string, dto: UpdatePromoCodeDto): Promise<PromoCodeEntity> {
    await this.findOne(id);

    if (dto.expiresAt) {
      const expiresAt = new Date(dto.expiresAt);
      if (expiresAt <= new Date()) {
        throw new BadRequestException('Expiration date must be in the future');
      }
    }

    const updated = await this.prisma.promoCode.update({
      where: { id },
      data: {
        ...(dto.discount !== undefined && { discount: dto.discount }),
        ...(dto.activationLimit !== undefined && {
          activationLimit: dto.activationLimit,
        }),
        ...(dto.expiresAt && { expiresAt: new Date(dto.expiresAt) }),
      },
      include: { _count: { select: { activations: true } } },
    });

    return new PromoCodeEntity(updated);
  }

  /**
   * DELETE PROMO CODE
   */
  async delete(id: string): Promise<{ deleted: boolean }> {
    await this.findOne(id);
    await this.prisma.promoCode.delete({ where: { id } });

    return { deleted: true };
  }
}
