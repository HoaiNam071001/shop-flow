import { Module } from '@nestjs/common';

import { PrismaModule } from '@/prisma/prisma.module';

import { StationRouterRepository } from './station-router.repository';
import { StationsController } from './stations.controller';
import { StationsRepository } from './stations.repository';
import { StationsService } from './stations.service';
import { StationRouter, StationStore } from './stations.types';

/** Kitchen stations and routing (docs/17-kitchen.md). The queue itself lives with orders (pos). */
@Module({
  imports: [PrismaModule],
  controllers: [StationsController],
  providers: [
    { provide: StationStore, useClass: StationsRepository },
    { provide: StationRouter, useClass: StationRouterRepository },
    StationsService,
  ],
  exports: [StationRouter],
})
export class KitchenModule {}
