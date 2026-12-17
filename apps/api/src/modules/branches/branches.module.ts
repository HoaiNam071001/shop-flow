import { Module } from '@nestjs/common';

import { PrismaModule } from '@/prisma/prisma.module';

import { BranchesController } from './branches.controller';
import { BranchesRepository } from './branches.repository';
import { BranchesService } from './branches.service';
import { BranchStore } from './branches.types';

@Module({
  imports: [PrismaModule],
  controllers: [BranchesController],
  providers: [{ provide: BranchStore, useClass: BranchesRepository }, BranchesService],
})
export class BranchesModule {}
