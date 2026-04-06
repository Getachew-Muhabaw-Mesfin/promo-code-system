import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';
import compression from 'compression';
import { Logger } from 'nestjs-pino';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.use(helmet());
  app.use(compression());
  app.setGlobalPrefix('api/v1', {
    exclude: ['admin/queues', 'status', 'metrics'],
  });
  const PORT = process.env.PORT || 5000;
  await app.listen(PORT);

  console.log(`🚀 API: http://localhost:${PORT}/api/v1`);
}
void bootstrap();
