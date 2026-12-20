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
  Put,
  Query,
} from '@nestjs/common';
import {
  PERMISSIONS,
  createProductSchema,
  productListQuerySchema,
  updateProductSchema,
  updateProductOptionsSchema,
  type UpdateProductOptions,
  updateProductModifierGroupsSchema,
  type UpdateProductModifierGroups,
  updateVariantSchema,
  variantInputSchema,
  type CreateProduct,
  type Product,
  type ProductListQuery,
  type UpdateProduct,
  type UpdateVariant,
  type Variant,
  type VariantInput,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { ProductsService, type ProductList } from './products.service';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('catalog/products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  list(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(productListQuerySchema)) query: ProductListQuery,
  ): Promise<ProductList> {
    return this.products.list(auth, query);
  }

  @Get(':id')
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  get(@CurrentUser() auth: AuthContext, @Param('id', uuid) id: string): Promise<Product> {
    return this.products.get(auth.organizationId, id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createProductSchema)) body: CreateProduct,
  ): Promise<Product> {
    return this.products.create(auth, body);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateProductSchema)) body: UpdateProduct,
  ): Promise<Product> {
    return this.products.update(auth, id, body);
  }

  @Put(':id/modifier-groups')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  setModifierGroups(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateProductModifierGroupsSchema))
    body: UpdateProductModifierGroups,
  ): Promise<Product> {
    return this.products.setModifierGroups(auth.organizationId, id, body.modifierGroupIds);
  }

  @Put(':id/options')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  setOptions(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateProductOptionsSchema)) body: UpdateProductOptions,
  ): Promise<Product> {
    return this.products.setOptions(auth.organizationId, id, body);
  }

  @Post(':id/variants')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  addVariant(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(variantInputSchema)) body: VariantInput,
  ): Promise<Variant> {
    return this.products.addVariant(auth.organizationId, id, body);
  }

  @Patch(':id/variants/:variantId')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  updateVariant(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Param('variantId', uuid) variantId: string,
    @Body(new ZodValidationPipe(updateVariantSchema)) body: UpdateVariant,
  ): Promise<Variant> {
    return this.products.updateVariant(auth.organizationId, id, variantId, body);
  }
}
