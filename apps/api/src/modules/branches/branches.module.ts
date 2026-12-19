import { Module } from '@nestjs/common';

import { AuditModule } from '@/modules/audit';
import { PrismaModule } from '@/prisma/prisma.module';

import { BranchAdminController } from './branch-admin.controller';
import { BranchAdminRepository } from './branch-admin.repository';
import { BranchAdminService } from './branch-admin.service';
import { BranchAdminStore } from './branch-admin.types';
import { BranchesController } from './branches.controller';
import { BranchesRepository } from './branches.repository';
import { BranchesService } from './branches.service';
import { BranchStore } from './branches.types';

/** The branch picker (C02) and A50 Chi nhánh. */
@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [BranchesController, BranchAdminController],
  providers: [
    { provide: BranchStore, useClass: BranchesRepository },
    { provide: BranchAdminStore, useClass: BranchAdminRepository },
    BranchesService,
    BranchAdminService,
  ],
})
export class BranchesModule {}
