import { Body, Controller, Get, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import {
  PERMISSIONS,
  floorPlanSchema,
  type FloorPlan,
  type FloorPlanView,
  type SavedFloorPlan,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { FloorPlanService } from './floor-plan.service';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('branches/:branchId/floor-plan')
export class FloorPlanController {
  constructor(private readonly service: FloorPlanService) {}

  @Get()
  @RequirePermission(PERMISSIONS.TABLE_VIEW)
  get(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
  ): Promise<FloorPlanView> {
    return this.service.get(auth, branchId);
  }

  @Put()
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  save(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Body(new ZodValidationPipe(floorPlanSchema)) plan: FloorPlan,
  ): Promise<SavedFloorPlan> {
    return this.service.save(auth, branchId, plan);
  }
}
