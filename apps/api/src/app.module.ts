import { randomUUID } from 'node:crypto';

import { Module, type DynamicModule } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

import { RateLimitModule } from '@/common/rate-limit';
import { DEVELOPMENT_ENV, REQUEST_ID_HEADER, REQUEST_ID_PATTERN } from '@/config/constants';
import { getEnv } from '@/config/env';
import { AuthModule } from '@/modules/auth';
import { BranchesModule } from '@/modules/branches';
import { CatalogModule } from '@/modules/catalog';
import { DevToolsModule } from '@/modules/dev-tools';
import { HealthModule } from '@/modules/health';
import { KitchenModule } from '@/modules/kitchen';
import { PaymentsModule } from '@/modules/payments';
import { PosModule } from '@/modules/pos';
import { RolesModule } from '@/modules/roles';
import { StaffModule } from '@/modules/staff';
import { PrismaModule } from '@/prisma/prisma.module';

function requestIdFrom(header: string | string[] | undefined): string {
  return typeof header === 'string' && REQUEST_ID_PATTERN.test(header) ? header : randomUUID();
}

@Module({
  imports: [
    // forRootAsync reads the env during bootstrap, so a bad env is reported by main.ts.
    LoggerModule.forRootAsync({
      useFactory: () => ({
        pinoHttp: {
          level: getEnv().LOG_LEVEL,
          genReqId: (request, response) => {
            const id = requestIdFrom(request.headers[REQUEST_ID_HEADER]);
            response.setHeader(REQUEST_ID_HEADER, id);
            return id;
          },
          redact: ['req.headers.authorization', 'req.headers.cookie'],
        },
      }),
    }),
    PrismaModule,
    // Before AuthModule: its guard must run first, so a flood is refused before any DB lookup.
    RateLimitModule,
    AuthModule,
    BranchesModule,
    CatalogModule,
    PosModule,
    KitchenModule,
    PaymentsModule,
    RolesModule,
    StaffModule,
    HealthModule,
  ],
})
export class AppModule {
  static forRoot(): DynamicModule {
    return {
      module: AppModule,
      imports: getEnv().NODE_ENV === DEVELOPMENT_ENV ? [DevToolsModule] : [],
    };
  }
}
