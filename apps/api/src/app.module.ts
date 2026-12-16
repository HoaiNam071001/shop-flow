import { randomUUID } from 'node:crypto';

import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

import { REQUEST_ID_HEADER } from '@/config/constants';
import { getEnv } from '@/config/env';
import { HealthModule } from '@/modules/health';
import { PrismaModule } from '@/prisma/prisma.module';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: getEnv().LOG_LEVEL,
        genReqId: (request, response) => {
          const incoming = request.headers[REQUEST_ID_HEADER];
          const id = typeof incoming === 'string' && incoming.length > 0 ? incoming : randomUUID();
          response.setHeader(REQUEST_ID_HEADER, id);
          return id;
        },
        redact: ['req.headers.authorization', 'req.headers.cookie'],
      },
    }),
    PrismaModule,
    HealthModule,
  ],
})
export class AppModule {}
