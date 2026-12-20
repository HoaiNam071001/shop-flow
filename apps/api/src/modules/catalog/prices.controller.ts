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
  priceBookListQuerySchema,
  priceVariantQuerySchema,
  priceSkuQuerySchema,
  priceSimulationQuerySchema,
  priceDraftSchema,
  priceDraftCreateSchema,
  type PriceBookListQuery,
  type PriceVariantQuery,
  type PriceVariantPage,
  type PriceSkuQuery,
  type PriceSkuResult,
  type PriceSimulationQuery,
  type PriceSimulation,
  type PriceDraft,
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
const book = `${books}/:id`;
const variant = 'variants/:variantId';

const pagePipe = new ZodValidationPipe(pricePageQuerySchema);
@Controller('catalog')
export class PricesController {
  constructor(private readonly prices: PricesService) {}
  @Get(books)
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  list(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(priceBookListQuerySchema)) page: PriceBookListQuery,
  ): Promise<PriceBookPage> {
    return this.prices.list(auth, page);
  }
  @Get(`${books}/variants`)
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  variants(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(priceVariantQuerySchema)) query: PriceVariantQuery,
  ): Promise<PriceVariantPage> {
    return this.prices.variantPage(auth, query);
  }
  @Post(`${books}/resolve-skus`)
  @HttpCode(HttpStatus.OK)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  resolveSkus(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(priceSkuQuerySchema)) query: PriceSkuQuery,
  ): Promise<PriceSkuResult> {
    return this.prices.resolveSkus(auth, query);
  }
  @Post(`${books}/draft`)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  createDraft(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(priceDraftCreateSchema)) draft: PriceDraft,
  ): Promise<PriceBook> {
    return this.prices.draft(auth, draft);
  }
  @Put(`${book}/draft`)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  updateDraft(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(priceDraftSchema)) draft: PriceDraft,
  ): Promise<PriceBook> {
    return this.prices.draft(auth, draft, id);
  }
  @Get(`${variant}/price-simulation`)
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  simulate(
    @CurrentUser() auth: AuthContext,
    @Param('variantId', uuid) id: string,
    @Query(new ZodValidationPipe(priceSimulationQuerySchema)) query: PriceSimulationQuery,
  ): Promise<PriceSimulation> {
    return this.prices.simulate(auth, id, query);
  }
  @Get(book)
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
  @Patch(book)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updatePriceBookSchema)) input: UpdatePriceBook,
  ): Promise<PriceBook> {
    return this.prices.update(auth, id, input);
  }
  @Put(`${book}/items`)
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  put(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(upsertPriceItemsSchema)) items: PriceBookItem[],
  ): Promise<void> {
    return this.prices.put(auth, id, items);
  }
  @Delete(`${book}/items/:variantId`)
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.CATALOG_MANAGE)
  remove(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Param('variantId', uuid) variantId: string,
  ): Promise<void> {
    return this.prices.remove(auth, id, variantId);
  }
  @Get(`${variant}/price`)
  @RequirePermission(PERMISSIONS.MENU_VIEW)
  resolve(
    @CurrentUser() auth: AuthContext,
    @Param('variantId', uuid) id: string,
    @Query(new ZodValidationPipe(priceQuerySchema)) query: PriceQuery,
  ): Promise<ResolvedPrice> {
    return this.prices.resolve(auth, id, query.branchId);
  }
}
