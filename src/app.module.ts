import { Module, RequestMethod } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { PrismaModule } from './prisma/prisma.module';
import { LoggerModule } from 'nestjs-pino';
import { ConfigModule } from '@nestjs/config';
import { join } from 'node:path';
const date = new Date();
const yyyy = date.getFullYear();
const mm = String(date.getMonth() + 1).padStart(2, '0');
const dd = String(date.getDate()).padStart(2, '0');
@Module({
  imports: [
    ConfigModule.forRoot(),
    LoggerModule.forRoot({
      pinoHttp: {
        autoLogging: false,
        transport: {
          targets: [
            {
              target: 'pino-pretty',
              level: 'info',
              options: {
                colorize: true,
              },
            },
            {
              target: 'pino-roll',
              level: 'info',
              options: {
                file: join(
                  process.cwd(),
                  'logs',
                  `log-${yyyy}-${mm}-${dd}.log`,
                ),
                frequency: 'daily',
                mkdir: true,
              },
            },
          ],
        },
      },
      exclude: [{ method: RequestMethod.ALL, path: 'health' }],
      forRoutes: [{ method: RequestMethod.ALL, path: '*path' }],
    }),
    PrismaModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}
