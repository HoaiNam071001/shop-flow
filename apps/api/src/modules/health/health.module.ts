import { Module } from '@nestjs/common';

import { DatabaseHealth, PrismaDatabaseHealth } from './database-health';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController],
  providers: [{ provide: DatabaseHealth, useClass: PrismaDatabaseHealth }],
})
export class HealthModule {}
