import { describe, it, expect } from 'vitest';
import { PromoCodeEntity } from '../src/modules/promo-codes/entities/promo-code.entity';

const base = {
  id: 'uuid-1',
  code: 'TEST10',
  discount: 10,
  activationLimit: 5,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('PromoCodeEntity', () => {
  it('computes remainingActivations correctly', () => {
    const entity = new PromoCodeEntity({
      ...base,
      expiresAt: new Date(Date.now() + 100_000),
      _count: { activations: 3 },
    });

    expect(entity.activationCount).toBe(3);
    expect(entity.remainingActivations).toBe(2);
  });

  it('clamps remainingActivations to 0 (never negative)', () => {
    const entity = new PromoCodeEntity({
      ...base,
      expiresAt: new Date(Date.now() + 100_000),
      _count: { activations: 10 }, // beyond limit
    });

    expect(entity.remainingActivations).toBe(0);
  });

  it('isExpired is true when expiresAt is in the past', () => {
    const entity = new PromoCodeEntity({
      ...base,
      expiresAt: new Date(Date.now() - 1000),
      _count: { activations: 0 },
    });

    expect(entity.isExpired).toBe(true);
  });

  it('isExpired is false when expiresAt is in the future', () => {
    const entity = new PromoCodeEntity({
      ...base,
      expiresAt: new Date(Date.now() + 100_000),
      _count: { activations: 0 },
    });

    expect(entity.isExpired).toBe(false);
  });

  it('isExhausted is true when activationCount >= activationLimit', () => {
    const entity = new PromoCodeEntity({
      ...base,
      expiresAt: new Date(Date.now() + 100_000),
      _count: { activations: 5 },
    });

    expect(entity.isExhausted).toBe(true);
  });

  it('handles missing _count gracefully (defaults to 0)', () => {
    const entity = new PromoCodeEntity({
      ...base,
      expiresAt: new Date(Date.now() + 100_000),
    });

    expect(entity.activationCount).toBe(0);
    expect(entity.remainingActivations).toBe(5);
    expect(entity.isExhausted).toBe(false);
  });
});
