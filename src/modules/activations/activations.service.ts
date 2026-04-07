import {
  Injectable,
  NotFoundException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ActivatePromoCodeDto } from './dto/activate-promo-code.dto';
import { QueryActivationDto } from './dto/query-activation.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivationEntity } from './entities/activation.entity';
import { Prisma } from '../../generated/prisma/client';
import { PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class ActivationsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Activate a promo code for an email.
   *
   * Safety guarantees:
   *  - Uses a serialisable transaction to avoid TOCTOU race conditions on
   *    the activation count check.
   *  - The unique index on (email, promo_code_id) prevents duplicate
   *    activations even under concurrent requests.
   */
  async activate(dto: ActivatePromoCodeDto): Promise<ActivationEntity> {
    const email = dto.email.toLowerCase().trim();
    const code = dto.code.toUpperCase().trim();

    const activation = await this.prisma.$transaction(
      async (tx) => {
        // Lock the promo code row for update to prevent concurrent over-activation
        const promo = await tx.$queryRaw<
          Array<{
            id: string;
            code: string;
            discount: number;
            activation_limit: number;
            expires_at: Date;
          }>
        >`
          SELECT id, code, discount, activation_limit, expires_at
          FROM promo_codes
          WHERE code = ${code}
          FOR UPDATE
        `;

        if (!promo.length) {
          throw new NotFoundException(`Promo code "${code}" not found`);
        }

        const promoRow = promo[0];

        // Check expiration
        if (new Date() > promoRow.expires_at) {
          throw new UnprocessableEntityException(
            `Promo code "${code}" has expired`,
          );
        }

        // Count current activations inside the transaction (consistent read)
        const activationCount = await tx.activation.count({
          where: { promoCodeId: promoRow.id },
        });

        if (activationCount >= promoRow.activation_limit) {
          throw new UnprocessableEntityException(
            `Promo code "${code}" has reached its activation limit`,
          );
        }

        // Check if this email already used this code
        const existingActivation = await tx.activation.findUnique({
          where: {
            email_promoCodeId: { email, promoCodeId: promoRow.id },
          },
        });

        if (existingActivation) {
          throw new ConflictException(
            `Email "${email}" has already activated promo code "${code}"`,
          );
        }

        // Create the activation
        return tx.activation.create({
          data: { email, promoCodeId: promoRow.id },
          include: { promoCode: true },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    return new ActivationEntity(activation);
  }

  async findAll(
    query: QueryActivationDto,
  ): Promise<PaginatedResult<ActivationEntity>> {
    const { page = 1, limit = 20, email, promoCodeId } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ActivationWhereInput = {};
    if (email) where.email = email.toLowerCase().trim();
    if (promoCodeId) where.promoCodeId = promoCodeId;

    const [total, records] = await this.prisma.$transaction([
      this.prisma.activation.count({ where }),
      this.prisma.activation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { activatedAt: 'desc' },
        include: { promoCode: true },
      }),
    ]);

    return {
      items: records.map((r) => new ActivationEntity(r)),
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

  async findOne(id: string): Promise<ActivationEntity> {
    const activation = await this.prisma.activation.findUnique({
      where: { id },
      include: { promoCode: true },
    });

    if (!activation) {
      throw new NotFoundException(`Activation with id "${id}" not found`);
    }

    return new ActivationEntity(activation);
  }

  /**
   * Return all activations for a given email (useful to check which codes a user has used).
   */
  async findByEmail(
    email: string,
    query: QueryActivationDto,
  ): Promise<PaginatedResult<ActivationEntity>> {
    return this.findAll({ ...query, email });
  }

  /**
   * Return all activations for a given promo code ID.
   */
  async findByPromoCode(
    promoCodeId: string,
    query: QueryActivationDto,
  ): Promise<PaginatedResult<ActivationEntity>> {
    return this.findAll({ ...query, promoCodeId });
  }
}
