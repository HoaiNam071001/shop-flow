import { Module } from '@nestjs/common';

import { AuditModule } from '@/modules/audit';
import { CatalogModule } from '@/modules/catalog';
import { PrismaModule } from '@/prisma/prisma.module';

import { FloorPlanController } from './floor-plan.controller';
import { FloorPlanRepository } from './floor-plan.repository';
import { FloorPlanService } from './floor-plan.service';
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
import { TableQrController } from './table-qr.controller';
import { TableQrRepository } from './table-qr.repository';
import { TableQrService } from './table-qr.service';
import { TableQrStore } from './table-qr.types';
import { TablesController } from './tables.controller';
import { TablesRepository } from './tables.repository';
import { TablesService } from './tables.service';
import { TableStore } from './tables.types';

/** POS: tables and orders of a branch (docs/16-pos.md). */
@Module({
  imports: [PrismaModule, CatalogModule, AuditModule],
  controllers: [
    FloorPlanController,
    TableQrController,
    TablesController,
    OrdersController,
    OrderActionsController,
    OrderBillsController,
  ],
  providers: [
    { provide: OrderStore, useClass: OrdersRepository },
    { provide: TableStore, useClass: TablesRepository },
    { provide: TableQrStore, useClass: TableQrRepository },
    TableQrService,
    OrderAccess,
    OrdersService,
    OrderItemsService,
    OrderFlowService,
    OrderBillsService,
    TablesService,
    FloorPlanRepository,
    FloorPlanService,
  ],
})
export class PosModule {}
