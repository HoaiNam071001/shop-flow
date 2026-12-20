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
import { ERROR_CODES, PERMISSIONS } from '@shopflow/contracts';
import {
  attributeDefinitionInputSchema,
  createCategorySchema,
  createProductTypeSchema,
  cursorQuerySchema,
  updateAttributeDefinitionSchema,
  updateCategorySchema,
  updateProductTypeSchema,
  type AttributeDefinition,
  type AttributeDefinitionInput,
  type Category,
  type CreateCategory,
  type CreateProductType,
  type CursorQuery,
  type ProductType,
  type UpdateAttributeDefinition,
  type UpdateCategory,
  type UpdateProductType,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, hasPermission, type AuthContext } from '@/modules/auth';

import { CategoriesService } from './categories.service';
import { ProductTypesService, type ProductTypeList } from './product-types.service';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('catalog')
export class CatalogController {
  constructor(
    private readonly types: ProductTypesService,
    private readonly categories: CategoriesService,
  ) {}

  @Get('product-types')
  listTypes(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(cursorQuerySchema)) query: CursorQuery,
  ): Promise<ProductTypeList> {
    if (
      !hasPermission(auth, PERMISSIONS.MENU_VIEW) &&
      !hasPermission(auth, PERMISSIONS.CATALOG_MANAGE)
    ) {
      throw new AppError(ERROR_CODES.FORBIDDEN, 'Product types require catalog or menu access', {
        status: HttpStatus.FORBIDDEN,
      });
    }
    return this.types.list(auth.organizationId, query);
  }

  @Post('product-types')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  createType(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createProductTypeSchema)) body: CreateProductType,
  ): Promise<ProductType> {
    return this.types.create(auth.organizationId, body);
  }

  @Patch('product-types/:id')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  updateType(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateProductTypeSchema)) body: UpdateProductType,
  ): Promise<ProductType> {
    return this.types.update(auth.organizationId, id, body);
  }

  @Post('product-types/:id/attributes')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  addAttribute(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(attributeDefinitionInputSchema)) body: AttributeDefinitionInput,
  ): Promise<AttributeDefinition> {
    return this.types.addAttribute(auth.organizationId, id, body);
  }

  @Patch('product-types/:id/attributes/:attributeId')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  updateAttribute(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Param('attributeId', uuid) attributeId: string,
    @Body(new ZodValidationPipe(updateAttributeDefinitionSchema)) body: UpdateAttributeDefinition,
  ): Promise<AttributeDefinition> {
    return this.types.updateAttribute(auth.organizationId, id, attributeId, body);
  }

  @Get('categories')
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  listCategories(@CurrentUser() auth: AuthContext): Promise<Category[]> {
    return this.categories.list(auth.organizationId);
  }

  @Post('categories')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  createCategory(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createCategorySchema)) body: CreateCategory,
  ): Promise<Category> {
    return this.categories.create(auth.organizationId, body);
  }

  @Patch('categories/:id')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  updateCategory(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateCategorySchema)) body: UpdateCategory,
  ): Promise<Category> {
    return this.categories.update(auth.organizationId, id, body);
  }
}
