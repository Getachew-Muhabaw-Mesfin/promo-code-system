import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';
@Injectable()
export class SeedService {
  constructor(private readonly prisma: PrismaService) {}
  async seed() {
    console.log('🌱 Seeding database...');
    await this.prisma.promoCode.createMany({
      data: [
        {
          code: 'WELCOME10',
          discount: 10,
          activationLimit: 100,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        },
        {
          code: 'SAVE25',
          discount: 25,
          activationLimit: 50,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
        {
          code: 'FLASH50',
          discount: 50,
          activationLimit: 10,
          expiresAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // 1 day
        },
      ],
      skipDuplicates: true,
    });

    console.log('✅ Seed complete.');
  }
}
