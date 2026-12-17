import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  PERMISSIONS,
  createStationSchema,
  cursorQuerySchema,
  updateStationSchema,
  type CreateStation,
  type CursorQuery,
  type Station,
  type UpdateStation,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { StationsService, type StationPage } from './stations.service';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('branches/:branchId/stations')
export class StationsController {
  constructor(private readonly stations: StationsService) {}

  @Get()
  @RequirePermission(PERMISSIONS.KITCHEN_VIEW)
  list(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Query(new ZodValidationPipe(cursorQuerySchema)) query: CursorQuery,
  ): Promise<StationPage> {
    return this.stations.list(auth, branchId, query);
  }

  @Post()
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Body(new ZodValidationPipe(createStationSchema)) input: CreateStation,
  ): Promise<Station> {
    return this.stations.create(auth, branchId, input);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateStationSchema)) input: UpdateStation,
  ): Promise<Station> {
    return this.stations.update(auth, branchId, id, input);
  }
}
