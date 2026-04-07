import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PromoCodesService } from '../src/modules/promo-codes/promo-codes.service';
import { PrismaService } from '../src/prisma/prisma.service';

// ─── helpers ────────────────────────────────────────────────────────────────

const futureDate = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
const pastDate = () => new Date(Date.now() - 1000);

const makePromo = (overrides = {}) => ({
  id: 'uuid-1',
  code: 'TEST10',
  discount: 10,
  activationLimit: 5,
  expiresAt: futureDate(),
  createdAt: new Date(),
  updatedAt: new Date(),
  _count: { activations: 0 },
  ...overrides,
});

// ─── mock prisma ────────────────────────────────────────────────────────────

const mockPrisma = {
  promoCode: {
    findUnique: vi.fn(),
    create: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    delete: vi.fn(),
  },
  $transaction: vi.fn(),
};

// ─── tests ──────────────────────────────────────────────────────────────────

describe('PromoCodesService', () => {
  let service: PromoCodesService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PromoCodesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PromoCodesService>(PromoCodesService);
  });

  // ── create ──────────────────────────────────────────────────────────────

  describe('create', () => {
    it('creates a promo code successfully', async () => {
      const dto = {
        code: 'TEST10',
        discount: 10,
        activationLimit: 5,
        expiresAt: futureDate().toISOString(),
      };

      mockPrisma.promoCode.findUnique.mockResolvedValue(null);
      mockPrisma.promoCode.create.mockResolvedValue(makePromo());

      const result = await service.create(dto);

      expect(result.code).toBe('TEST10');
      expect(result.discount).toBe(10);
      expect(result.isExpired).toBe(false);
      expect(result.activationCount).toBe(0);
      expect(mockPrisma.promoCode.create).toHaveBeenCalledOnce();
    });

    it('throws BadRequestException when expiry is in the past', async () => {
      const dto = {
        code: 'OLD10',
        discount: 10,
        activationLimit: 5,
        expiresAt: pastDate().toISOString(),
      };

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(mockPrisma.promoCode.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException when code already exists', async () => {
      const dto = {
        code: 'TEST10',
        discount: 10,
        activationLimit: 5,
        expiresAt: futureDate().toISOString(),
      };

      mockPrisma.promoCode.findUnique.mockResolvedValue(makePromo());

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(mockPrisma.promoCode.create).not.toHaveBeenCalled();
    });
  });

  // ── findAll ─────────────────────────────────────────────────────────────

  describe('findAll', () => {
    it('returns paginated promo codes', async () => {
      const promos = [makePromo(), makePromo({ id: 'uuid-2', code: 'SAVE20' })];

      mockPrisma.$transaction.mockResolvedValue([2, promos]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.items).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.hasNext).toBe(false);
    });
  });

  // ── findOne ─────────────────────────────────────────────────────────────

  describe('findOne', () => {
    it('returns a promo code by id', async () => {
      mockPrisma.promoCode.findUnique.mockResolvedValue(makePromo());

      const result = await service.findOne('uuid-1');

      expect(result.id).toBe('uuid-1');
    });

    it('throws NotFoundException when promo not found', async () => {
      mockPrisma.promoCode.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  // ── findByCode ──────────────────────────────────────────────────────────

  describe('findByCode', () => {
    it('returns a promo code by code string', async () => {
      mockPrisma.promoCode.findUnique.mockResolvedValue(makePromo());

      const result = await service.findByCode('test10');

      expect(result.code).toBe('TEST10');
    });

    it('throws NotFoundException when code not found', async () => {
      mockPrisma.promoCode.findUnique.mockResolvedValue(null);

      await expect(service.findByCode('NOPE')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  // ── delete ──────────────────────────────────────────────────────────────

  describe('delete', () => {
    it('deletes a promo code and returns deleted: true', async () => {
      mockPrisma.promoCode.findUnique.mockResolvedValue(makePromo());
      mockPrisma.promoCode.delete.mockResolvedValue(makePromo());

      const result = await service.delete('uuid-1');

      expect(result.deleted).toBe(true);
    });

    it('throws NotFoundException when trying to delete missing code', async () => {
      mockPrisma.promoCode.findUnique.mockResolvedValue(null);

      await expect(service.delete('ghost')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  // ── entity computed fields ───────────────────────────────────────────────

  describe('PromoCodeEntity computed fields', () => {
    it('marks code as expired when expiresAt is in the past', async () => {
      mockPrisma.promoCode.findUnique.mockResolvedValue(
        makePromo({ expiresAt: pastDate() }),
      );

      const result = await service.findOne('uuid-1');

      expect(result.isExpired).toBe(true);
    });

    it('marks code as exhausted when activations >= limit', async () => {
      mockPrisma.promoCode.findUnique.mockResolvedValue(
        makePromo({ activationLimit: 3, _count: { activations: 3 } }),
      );

      const result = await service.findOne('uuid-1');

      expect(result.isExhausted).toBe(true);
      expect(result.remainingActivations).toBe(0);
    });
  });
});
