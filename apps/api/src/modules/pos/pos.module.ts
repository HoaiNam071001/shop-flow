import { Module } from '@nestjs/common';

import { AuditModule } from '@/modules/audit';
import { CatalogModule } from '@/modules/catalog';
import { KitchenModule } from '@/modules/kitchen';
import { RealtimeModule } from '@/modules/realtime';
import { PrismaModule } from '@/prisma/prisma.module';

import { KitchenController } from './kitchen.controller';
import { KitchenService } from './kitchen.service';
import { OrderAccess } from './order-access';
import { OrderActionsController } from './order-actions.controller';
import { OrderBillsController } from './order-bills.controller';
import { OrderBillsService } from './order-bills.service';
import { OrderFlowService } from './order-flow.service';
import { OrderItemsService } from './order-items.service';
import { OrdersController } from './orders.controller';
import { OrdersRepository } from './orders.repository';
import { OrdersService } from './orders.service';
import { OrderStore } from './orders.types';
import { TablesController } from './tables.controller';
import { TablesRepository } from './tables.repository';
import { TablesService } from './tables.service';
import { TableStore } from './tables.types';

/** POS: tables and orders of a branch (docs/16-pos.md). */
@Module({
  imports: [PrismaModule, CatalogModule, KitchenModule, RealtimeModule, AuditModule],
  controllers: [
    TablesController,
    OrdersController,
    OrderActionsController,
    OrderBillsController,
    KitchenController,
  ],
  providers: [
    { provide: OrderStore, useClass: OrdersRepository },
    { provide: TableStore, useClass: TablesRepository },
    OrderAccess,
    OrdersService,
    OrderItemsService,
    OrderFlowService,
    OrderBillsService,
    TablesService,
    KitchenService,
  ],
})
export class PosModule {}
