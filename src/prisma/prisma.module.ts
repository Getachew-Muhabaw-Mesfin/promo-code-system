import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { SeedService } from './seed';

@Global()
@Module({
  providers: [PrismaService, SeedService],
  exports: [PrismaService, SeedService],
})
export class PrismaModule {}
