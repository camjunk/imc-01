import { NestFactory } from '@nestjs/core';
import { HttpException, HttpStatus, ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      transformOptions: { enableImplicitConversion: false },
      exceptionFactory: (errors) =>
        new HttpException(
          {
            code: 40001,
            message: errors
              .flatMap((error) => Object.values(error.constraints ?? {}))
              .join('; '),
            data: null,
            traceId: crypto.randomUUID(),
          },
          HttpStatus.BAD_REQUEST,
        ),
    }),
  );
  const allowedOrigins = [
    process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
    process.env.FRONTEND_URL,
  ].filter((origin): origin is string => Boolean(origin));

  app.enableCors({
    origin: allowedOrigins,
  });
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
