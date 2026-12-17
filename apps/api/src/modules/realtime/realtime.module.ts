import { Module } from '@nestjs/common';

import { PrismaModule } from '@/prisma/prisma.module';

import { EventBus } from './event-bus';
import { RealtimeBranchesRepository } from './realtime-branches.repository';
import { RealtimeStreams } from './realtime-streams.service';
import { RealtimeController } from './realtime.controller';
import { RealtimeBranches } from './realtime.types';
import { RedisEventBus } from './redis-event-bus';

/** Realtime change events: Redis pub/sub between instances, SSE to the screens. */
@Module({
  imports: [PrismaModule],
  controllers: [RealtimeController],
  providers: [
    { provide: EventBus, useClass: RedisEventBus },
    { provide: RealtimeBranches, useClass: RealtimeBranchesRepository },
    RealtimeStreams,
  ],
  exports: [EventBus],
})
export class RealtimeModule {}
