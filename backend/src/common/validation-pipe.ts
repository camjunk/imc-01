import { HttpException, HttpStatus, ValidationPipe } from '@nestjs/common';

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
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
  });
}
