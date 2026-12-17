import { Module } from '@nestjs/common';

import { PrismaModule } from '@/prisma/prisma.module';

import {
  CATALOG_STORE,
  MODIFIER_GROUP_STORE,
  OPTION_GROUP_STORE,
  PRODUCT_STORE,
} from './catalog.constants';
import { CatalogController } from './catalog.controller';
import { CatalogRepository } from './catalog.repository';
import { CategoriesService } from './categories.service';
import { ModifierGroupsController } from './modifier-groups.controller';
import { ModifierGroupRepository } from './modifier-groups.repository';
import { ModifierGroupsService } from './modifier-groups.service';
import { OptionGroupsController } from './option-groups.controller';
import { OptionGroupRepository } from './option-groups.repository';
import { OptionGroupsService } from './option-groups.service';
import { PricesController } from './prices.controller';
import { PriceRepository } from './prices.repository';
import { PricesService } from './prices.service';
import { PriceStore } from './prices.types';
import { ProductTypesService } from './product-types.service';
import { ProductsController } from './products.controller';
import { ProductRepository } from './products.repository';
import { ProductsService } from './products.service';
import { SellableRepository } from './sellable.repository';
import { SellableLookup } from './sellable.types';

@Module({
  imports: [PrismaModule],
  controllers: [
    CatalogController,
    ModifierGroupsController,
    OptionGroupsController,
    ProductsController,
    PricesController,
  ],
  providers: [
    PricesService,
    { provide: PriceStore, useClass: PriceRepository },
    CatalogRepository,
    ModifierGroupRepository,
    OptionGroupRepository,
    ProductRepository,
    { provide: CATALOG_STORE, useExisting: CatalogRepository },
    { provide: MODIFIER_GROUP_STORE, useExisting: ModifierGroupRepository },
    { provide: OPTION_GROUP_STORE, useExisting: OptionGroupRepository },
    { provide: PRODUCT_STORE, useExisting: ProductRepository },
    ProductTypesService,
    CategoriesService,
    ModifierGroupsService,
    OptionGroupsService,
    ProductsService,
    { provide: SellableLookup, useClass: SellableRepository },
  ],
  exports: [SellableLookup],
})
export class CatalogModule {}
