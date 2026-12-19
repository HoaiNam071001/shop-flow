import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  PERMISSIONS,
  createStaffSchema,
  resetPasswordSchema,
  staffQuerySchema,
  updateStaffSchema,
  type CreateStaff,
  type ResetPassword,
  type Staff,
  type StaffQuery,
  type UpdateStaff,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { StaffService, type StaffPage } from './staff.service';

const IdPipe = new ParseUUIDPipe({ version: '7' });

@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Get()
  @RequirePermission(PERMISSIONS.USER_MANAGE)
  list(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(staffQuerySchema)) query: StaffQuery,
  ): Promise<StaffPage> {
    return this.staff.list(auth, query);
  }

  @Post()
  @RequirePermission(PERMISSIONS.USER_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createStaffSchema)) body: CreateStaff,
  ): Promise<Staff> {
    return this.staff.create(auth, body);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.USER_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', IdPipe) id: string,
    @Body(new ZodValidationPipe(updateStaffSchema)) body: UpdateStaff,
  ): Promise<Staff> {
    return this.staff.update(auth, id, body);
  }

  @Post(':id/lock')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(PERMISSIONS.USER_MANAGE)
  lock(@CurrentUser() auth: AuthContext, @Param('id', IdPipe) id: string): Promise<Staff> {
    return this.staff.lock(auth, id);
  }

  @Post(':id/unlock')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(PERMISSIONS.USER_MANAGE)
  unlock(@CurrentUser() auth: AuthContext, @Param('id', IdPipe) id: string): Promise<Staff> {
    return this.staff.unlock(auth, id);
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.USER_MANAGE)
  resetPassword(
    @CurrentUser() auth: AuthContext,
    @Param('id', IdPipe) id: string,
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPassword,
  ): Promise<void> {
    return this.staff.resetPassword(auth, id, body);
  }
}
