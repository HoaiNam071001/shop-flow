import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import {
  PERMISSIONS,
  tableQrQuerySchema,
  tableQrSettingsSchema,
  type TableQrIssued,
  type TableQrPage,
  type TableQrQuery,
  type TableQrSettings,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { TableQrService } from './table-qr.service';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('branches/:branchId')
export class TableQrController {
  constructor(private readonly service: TableQrService) {}

  @Get('table-qr')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  list(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Query(new ZodValidationPipe(tableQrQuerySchema)) query: TableQrQuery,
  ): Promise<TableQrPage> {
    return this.service.list(auth, branchId, query);
  }

  @Put('table-qr/settings')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  setEnabled(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Body(new ZodValidationPipe(tableQrSettingsSchema)) input: TableQrSettings,
  ): Promise<TableQrSettings> {
    return this.service.setEnabled(auth, branchId, input);
  }

  @Post('tables/:id/qr')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  issue(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Param('id', uuid) id: string,
  ): Promise<TableQrIssued> {
    return this.service.issue(auth, branchId, id);
  }
}
