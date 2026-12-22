import { Module } from '@nestjs/common';

import { AuditModule } from '@/modules/audit';
import { PrismaModule } from '@/prisma/prisma.module';

import { KitchenSetupRepository } from './kitchen-setup.repository';
import { KitchenSetupService } from './kitchen-setup.service';
import { PrintersController } from './printers.controller';
import { StationsController } from './stations.controller';

/** Kitchen: stations, routing and printers (A52). The KDS screens join this module later. */
@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [StationsController, PrintersController],
  providers: [KitchenSetupRepository, KitchenSetupService],
})
export class KitchenModule {}
