import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';

import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import { API_PREFIX, HTTP_PATHS_WITHOUT_PREFIX } from '@/config/constants';
import { getEnv } from '@/config/env';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const env = getEnv();
  const app = await NestFactory.create(AppModule.forRoot());
  app.useLogger(app.get(Logger));
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix(API_PREFIX, { exclude: HTTP_PATHS_WITHOUT_PREFIX });
  app.enableCors({ origin: env.CORS_ORIGIN });
  app.enableShutdownHooks();
  await app.listen(env.API_PORT);
}

bootstrap().catch((error: unknown) => {
  console.error('API failed to start', error);
  process.exitCode = 1;
});
