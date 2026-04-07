import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';
import compression from 'compression';
import { Logger } from 'nestjs-pino';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );
  app.use(compression());
  app.setGlobalPrefix('api/v1', {
    exclude: ['admin/queues', 'status', 'metrics'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  const config = new DocumentBuilder()
    .setTitle('PROMO CODE SYSTEM REST API')
    .setDescription(
      'API documentation for the Promo Code System, built with NestJS and Prisma ORM. This API allows you to create, manage, and activate promo codes with various constraints and features.',
    )
    .setVersion('1.0')
    .addTag('promo-codes')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, documentFactory);
  const PORT = process.env.PORT || 5000;
  await app.listen(PORT);

  console.log(`🚀 API: http://localhost:${PORT}/api/v1`);
  console.log(`📊 Swagger: http://localhost:${PORT}/docs`);
}
void bootstrap();
