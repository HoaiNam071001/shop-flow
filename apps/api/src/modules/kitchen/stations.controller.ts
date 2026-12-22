import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import {
  PERMISSIONS,
  defaultStationSchema,
  stationActiveSchema,
  stationInputSchema,
  stationOrderSchema,
  type DefaultStation,
  type KitchenSetup,
  type StationActive,
  type StationInput,
  type StationOrder,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { KitchenSetupService } from './kitchen-setup.service';

const uuid = new ParseUUIDPipe({ version: '7' });

/** A52 stations. Every write answers the whole kitchen setup of the branch. */
@Controller('branches/:branchId')
export class StationsController {
  constructor(private readonly setup: KitchenSetupService) {}

  @Get('kitchen-setup')
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  get(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
  ): Promise<KitchenSetup> {
    return this.setup.get(auth, branchId);
  }

  @Post('stations')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Body(new ZodValidationPipe(stationInputSchema)) body: StationInput,
  ): Promise<KitchenSetup> {
    return this.setup.createStation(auth, branchId, body);
  }

  @Put('stations/order')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  arrange(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Body(new ZodValidationPipe(stationOrderSchema)) body: StationOrder,
  ): Promise<KitchenSetup> {
    return this.setup.arrangeStations(auth, branchId, body.ids);
  }

  @Put('stations/default')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  setDefault(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Body(new ZodValidationPipe(defaultStationSchema)) body: DefaultStation,
  ): Promise<KitchenSetup> {
    return this.setup.setDefaultStation(auth, branchId, body.stationId);
  }

  @Put('stations/:id')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(stationInputSchema)) body: StationInput,
  ): Promise<KitchenSetup> {
    return this.setup.updateStation(auth, { branchId, id }, body);
  }

  @Put('stations/:id/active')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  setActive(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(stationActiveSchema)) body: StationActive,
  ): Promise<KitchenSetup> {
    return this.setup.setStationActive(auth, { branchId, id }, body.isActive);
  }
}
