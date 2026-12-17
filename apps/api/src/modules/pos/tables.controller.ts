import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  PERMISSIONS,
  createTableSchema,
  tableListQuerySchema,
  updateTableSchema,
  type CreateTable,
  type PosTable,
  type TableListQuery,
  type UpdateTable,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { TablesService, type TablePage } from './tables.service';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('branches/:branchId/tables')
export class TablesController {
  constructor(private readonly tables: TablesService) {}

  @Get()
  @RequirePermission(PERMISSIONS.TABLE_VIEW)
  list(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Query(new ZodValidationPipe(tableListQuerySchema)) query: TableListQuery,
  ): Promise<TablePage> {
    return this.tables.list(auth, branchId, query);
  }

  @Post()
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Body(new ZodValidationPipe(createTableSchema)) input: CreateTable,
  ): Promise<PosTable> {
    return this.tables.create(auth, branchId, input);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateTableSchema)) input: UpdateTable,
  ): Promise<PosTable> {
    return this.tables.update(auth, branchId, id, input);
  }
}
