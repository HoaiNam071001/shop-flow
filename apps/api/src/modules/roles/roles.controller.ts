import {
  Body,
  Controller,
  Delete,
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
  createRoleSchema,
  roleQuerySchema,
  updateRoleSchema,
  type CreateRole,
  type Role,
  type RoleQuery,
  type UpdateRole,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { RolesService, type RolePage } from './roles.service';

const uuid = new ParseUUIDPipe({ version: '7' });

/** A41 Role và permission. Reading the list is also open to `user.manage`: the service checks. */
@Controller('roles')
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  list(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(roleQuerySchema)) query: RoleQuery,
  ): Promise<RolePage> {
    return this.roles.list(auth, query);
  }

  @Post()
  @RequirePermission(PERMISSIONS.ROLE_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createRoleSchema)) input: CreateRole,
  ): Promise<Role> {
    return this.roles.create(auth, input);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.ROLE_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateRoleSchema)) input: UpdateRole,
  ): Promise<Role> {
    return this.roles.update(auth, id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.ROLE_MANAGE)
  remove(@CurrentUser() auth: AuthContext, @Param('id', uuid) id: string): Promise<void> {
    return this.roles.remove(auth, id);
  }
}
