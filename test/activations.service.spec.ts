import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ActivationsService } from '../src/modules/activations/activations.service';
import { PrismaService } from '../src/prisma/prisma.service';

const futureDate = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
const pastDate = () => new Date(Date.now() - 1000);

const makePromoRow = (overrides = {}) => ({
  id: 'promo-uuid-1',
  code: 'SAVE25',
  discount: 25,
  activation_limit: 10,
  expires_at: futureDate(),
  ...overrides,
});

const makeActivation = (overrides = {}) => ({
  id: 'act-uuid-1',
  email: 'user@example.com',
  promoCodeId: 'promo-uuid-1',
  activatedAt: new Date(),
  promoCode: {
    id: 'promo-uuid-1',
    code: 'SAVE25',
    discount: 25,
    activationLimit: 10,
    expiresAt: futureDate(),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  ...overrides,
});

// ─── mock prisma ────────────────────────────────────────────────────────────

const mockTx = {
  $queryRaw: vi.fn(),
  activation: {
    count: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    findMany: vi.fn(),
  },
};

const mockPrisma = {
  $transaction: vi.fn(),
  activation: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
  },
};

// ─── tests ──────────────────────────────────────────────────────────────────

describe('ActivationsService', () => {
  let service: ActivationsService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ActivationsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ActivationsService>(ActivationsService);
  });

  // ── activate ─────────────────────────────────────────────────────────────

  describe('activate', () => {
    const dto = { email: 'user@example.com', code: 'SAVE25' };

    const setupTx = () => {
      mockPrisma.$transaction.mockImplementation(
        async <T>(fn: (tx: typeof mockTx) => Promise<T>): Promise<T> => {
          return fn(mockTx);
        },
      );
    };

    it('activates a promo code successfully', async () => {
      setupTx();
      mockTx.$queryRaw.mockResolvedValue([makePromoRow()]);
      mockTx.activation.count.mockResolvedValue(0);
      mockTx.activation.findUnique.mockResolvedValue(null);
      mockTx.activation.create.mockResolvedValue(makeActivation());

      const result = await service.activate(dto);

      expect(result.email).toBe('user@example.com');
      expect(result.code).toBe('SAVE25');
      expect(result.discount).toBe(25);
    });

    it('normalises email to lowercase', async () => {
      setupTx();
      mockTx.$queryRaw.mockResolvedValue([makePromoRow()]);
      mockTx.activation.count.mockResolvedValue(0);
      mockTx.activation.findUnique.mockResolvedValue(null);
      mockTx.activation.create.mockResolvedValue(makeActivation());

      await service.activate({ email: 'USER@EXAMPLE.COM', code: 'SAVE25' });

      expect(mockTx.activation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ email: 'user@example.com' }),
        }),
      );
    });

    it('throws NotFoundException when code does not exist', async () => {
      setupTx();
      mockTx.$queryRaw.mockResolvedValue([]);

      await expect(service.activate(dto)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('throws UnprocessableEntityException when code is expired', async () => {
      setupTx();
      mockTx.$queryRaw.mockResolvedValue([
        makePromoRow({ expires_at: pastDate() }),
      ]);

      await expect(service.activate(dto)).rejects.toBeInstanceOf(
        UnprocessableEntityException,
      );
    });

    it('throws UnprocessableEntityException when activation limit is reached', async () => {
      setupTx();
      mockTx.$queryRaw.mockResolvedValue([
        makePromoRow({ activation_limit: 5 }),
      ]);
      mockTx.activation.count.mockResolvedValue(5);

      await expect(service.activate(dto)).rejects.toBeInstanceOf(
        UnprocessableEntityException,
      );
    });

    it('throws ConflictException when email already activated the code', async () => {
      setupTx();
      mockTx.$queryRaw.mockResolvedValue([makePromoRow()]);
      mockTx.activation.count.mockResolvedValue(1);
      mockTx.activation.findUnique.mockResolvedValue(makeActivation());

      await expect(service.activate(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  // ── findAll ──────────────────────────────────────────────────────────────

  describe('findAll', () => {
    it('returns paginated activations', async () => {
      const activations = [
        makeActivation(),
        makeActivation({ id: 'act-uuid-2' }),
      ];
      mockPrisma.$transaction.mockResolvedValue([2, activations]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.items).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
    });

    it('filters by email', async () => {
      const activations = [makeActivation()];
      mockPrisma.$transaction.mockResolvedValue([1, activations]);

      const result = await service.findAll({
        page: 1,
        limit: 10,
        email: 'user@example.com',
      });

      expect(result.items).toHaveLength(1);
    });
  });

  // ── findOne ──────────────────────────────────────────────────────────────

  describe('findOne', () => {
    it('returns activation by id', async () => {
      mockPrisma.activation.findUnique.mockResolvedValue(makeActivation());

      const result = await service.findOne('act-uuid-1');

      expect(result.id).toBe('act-uuid-1');
    });

    it('throws NotFoundException when not found', async () => {
      mockPrisma.activation.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
