import { ApiProperty } from '@nestjs/swagger';

export interface Activation {
  id: string;
  email: string;
  promoCodeId: string;
  activatedAt: Date;
  promoCode: {
    code: string;
    discount: number;
  };
}
export class ActivationEntity {
  @ApiProperty({ example: 'clxyz5678' })
  id: string;

  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @ApiProperty({ example: 'SUMMER25' })
  code: string;

  @ApiProperty({ example: 25 })
  discount: number;

  @ApiProperty({ example: 'clxyz1234' })
  promoCodeId: string;

  @ApiProperty({ example: '2026-06-01T12:00:00.000Z' })
  activatedAt: Date;

  constructor(activation: Activation) {
    this.id = activation.id;
    this.email = activation.email;
    this.code = activation.promoCode.code;
    this.discount = activation.promoCode.discount;
    this.promoCodeId = activation.promoCodeId;
    this.activatedAt = activation.activatedAt;
  }
}
