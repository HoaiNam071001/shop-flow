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
  createOptionGroupSchema,
  cursorQuerySchema,
  optionValueInputSchema,
  updateOptionGroupSchema,
  updateOptionValueSchema,
  type CreateOptionGroup,
  type CursorQuery,
  type OptionGroup,
  type OptionValue,
  type OptionValueInput,
  type UpdateOptionGroup,
  type UpdateOptionValue,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { OptionGroupsService, type OptionGroupList } from './option-groups.service';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('catalog/option-groups')
export class OptionGroupsController {
  constructor(private readonly groups: OptionGroupsService) {}

  @Get()
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  list(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(cursorQuerySchema)) query: CursorQuery,
  ): Promise<OptionGroupList> {
    return this.groups.list(auth.organizationId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createOptionGroupSchema)) body: CreateOptionGroup,
  ): Promise<OptionGroup> {
    return this.groups.create(auth.organizationId, body);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateOptionGroupSchema)) body: UpdateOptionGroup,
  ): Promise<OptionGroup> {
    return this.groups.update(auth.organizationId, id, body);
  }

  @Post(':id/values')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  addValue(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(optionValueInputSchema)) body: OptionValueInput,
  ): Promise<OptionValue> {
    return this.groups.addValue(auth.organizationId, id, body);
  }

  @Patch(':id/values/:valueId')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  updateValue(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Param('valueId', uuid) valueId: string,
    @Body(new ZodValidationPipe(updateOptionValueSchema)) body: UpdateOptionValue,
  ): Promise<OptionValue> {
    return this.groups.updateValue(auth.organizationId, id, valueId, body);
  }
}
