import { Module } from '@nestjs/common';

import { AuditModule } from '@/modules/audit';
import { AuthModule } from '@/modules/auth';
import { PrismaModule } from '@/prisma/prisma.module';

import { StaffController } from './staff.controller';
import { StaffRepository } from './staff.repository';
import { StaffService } from './staff.service';
import { StaffStore } from './staff.types';

/** A40 Nhân viên. */
@Module({
  imports: [PrismaModule, AuditModule, AuthModule],
  controllers: [StaffController],
  providers: [{ provide: StaffStore, useClass: StaffRepository }, StaffService],
})
export class StaffModule {}
