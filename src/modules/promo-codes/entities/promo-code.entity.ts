import { ApiProperty } from '@nestjs/swagger';

export interface RawPromoCode {
  id: string;
  code: string;
  discount: number;
  activationLimit: number;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
  _count?: { activations: number };
}

export class PromoCodeEntity {
  @ApiProperty({ example: 'clxyz1234' })
  id!: string;

  @ApiProperty({ example: 'SUMMER25' })
  code!: string;

  @ApiProperty({ example: 25 })
  discount!: number;

  @ApiProperty({ example: 50 })
  activationLimit!: number;

  @ApiProperty({ example: 10 })
  activationCount!: number;

  @ApiProperty({ example: 40 })
  remainingActivations!: number;

  @ApiProperty({ example: '2026-12-31T23:59:59.000Z' })
  expiresAt!: Date;

  @ApiProperty({ example: false })
  isExpired!: boolean;

  @ApiProperty({ example: false })
  isExhausted!: boolean;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  updatedAt!: Date;

  constructor(promo: RawPromoCode) {
    const count: number = promo._count?.activations ?? 0;
    this.id = promo.id;
    this.code = promo.code;
    this.discount = promo.discount;
    this.activationLimit = promo.activationLimit;
    this.activationCount = count;
    this.remainingActivations = Math.max(0, promo.activationLimit - count);
    this.expiresAt = promo.expiresAt;
    this.isExpired = new Date() > promo.expiresAt;
    this.isExhausted = count >= promo.activationLimit;
    this.createdAt = promo.createdAt;
    this.updatedAt = promo.updatedAt;
  }
}
