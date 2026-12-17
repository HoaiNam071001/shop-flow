import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Delete,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import {
  PERMISSIONS,
  pricePageQuerySchema,
  priceQuerySchema,
  createPriceBookSchema,
  updatePriceBookSchema,
  upsertPriceItemsSchema,
  type PriceQuery,
  type PriceBook,
  type CreatePriceBook,
  type PriceBookItem,
  type CursorQuery,
  type PriceBookDetail,
  type PriceBookPage,
  type UpdatePriceBook,
  type ResolvedPrice,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { PricesService } from './prices.service';

const uuid = new ParseUUIDPipe({ version: '7' });
const books = 'price-books';
const pagePipe = new ZodValidationPipe(pricePageQuerySchema);
@Controller('catalog')
export class PricesController {
  constructor(private readonly prices: PricesService) {}
  @Get(books)
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  list(
    @CurrentUser() auth: AuthContext,
    @Query(pagePipe) page: CursorQuery,
  ): Promise<PriceBookPage> {
    return this.prices.list(auth, page);
  }
  @Get('price-books/:id')
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  get(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Query(pagePipe) page: CursorQuery,
  ): Promise<PriceBookDetail> {
    return this.prices.get(auth, id, page);
  }
  @Post(books)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createPriceBookSchema)) input: CreatePriceBook,
  ): Promise<PriceBook> {
    return this.prices.create(auth, input);
  }
  @Patch('price-books/:id')
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updatePriceBookSchema)) input: UpdatePriceBook,
  ): Promise<PriceBook> {
    return this.prices.update(auth, id, input);
  }
  @Put('price-books/:id/items')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  put(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(upsertPriceItemsSchema)) items: PriceBookItem[],
  ): Promise<void> {
    return this.prices.put(auth, id, items);
  }
  @Delete('price-books/:id/items/:variantId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  remove(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Param('variantId', uuid) variantId: string,
  ): Promise<void> {
    return this.prices.remove(auth, id, variantId);
  }
  @Get('variants/:variantId/price')
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  resolve(
    @CurrentUser() auth: AuthContext,
    @Param('variantId', uuid) id: string,
    @Query(new ZodValidationPipe(priceQuerySchema)) query: PriceQuery,
  ): Promise<ResolvedPrice> {
    return this.prices.resolve(auth, id, query.branchId);
  }
}
