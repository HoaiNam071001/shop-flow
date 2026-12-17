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
  createModifierGroupSchema,
  modifierGroupListQuerySchema,
  createModifierSchema,
  updateModifierGroupSchema,
  updateModifierSchema,
  type CreateModifierGroup,
  type CursorQuery,
  type ModifierGroup,
  type Modifier,
  type CreateModifier,
  type UpdateModifierGroup,
  type UpdateModifier,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { ModifierGroupsService, type ModifierGroupList } from './modifier-groups.service';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('catalog/modifier-groups')
export class ModifierGroupsController {
  constructor(private readonly groups: ModifierGroupsService) {}

  @Get()
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  list(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(modifierGroupListQuerySchema)) query: CursorQuery,
  ): Promise<ModifierGroupList> {
    return this.groups.list(auth.organizationId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createModifierGroupSchema)) body: CreateModifierGroup,
  ): Promise<ModifierGroup> {
    return this.groups.create(auth.organizationId, body);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateModifierGroupSchema)) body: UpdateModifierGroup,
  ): Promise<ModifierGroup> {
    return this.groups.update(auth.organizationId, id, body);
  }

  @Post(':id/modifiers')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  addModifier(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(createModifierSchema)) body: CreateModifier,
  ): Promise<Modifier> {
    return this.groups.addModifier(auth.organizationId, id, body);
  }

  @Patch(':id/modifiers/:modifierId')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  updateModifier(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Param('modifierId', uuid) modifierId: string,
    @Body(new ZodValidationPipe(updateModifierSchema)) body: UpdateModifier,
  ): Promise<Modifier> {
    return this.groups.updateModifier(auth.organizationId, id, modifierId, body);
  }
}
