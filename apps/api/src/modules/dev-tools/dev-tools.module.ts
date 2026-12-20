import { Module } from '@nestjs/common';

import { MigrationStatusController } from './migration-status.controller';
import { MigrationStatusService } from './migration-status.service';
import { MigrationStore } from './migration-store';
import { PrismaMigrationStore } from './prisma-migration-store';

@Module({
  controllers: [MigrationStatusController],
  providers: [MigrationStatusService, { provide: MigrationStore, useClass: PrismaMigrationStore }],
})
export class DevToolsModule {}
