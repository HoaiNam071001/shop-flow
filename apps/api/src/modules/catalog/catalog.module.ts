import { Module } from '@nestjs/common';

import { PrismaModule } from '@/prisma/prisma.module';

import { CATALOG_STORE, OPTION_GROUP_STORE, PRODUCT_STORE } from './catalog.constants';
import { CatalogController } from './catalog.controller';
import { CatalogRepository } from './catalog.repository';
import { CategoriesService } from './categories.service';
import { OptionGroupsController } from './option-groups.controller';
import { OptionGroupRepository } from './option-groups.repository';
import { OptionGroupsService } from './option-groups.service';
import { ProductTypesService } from './product-types.service';
import { ProductsController } from './products.controller';
import { ProductRepository } from './products.repository';
import { ProductsService } from './products.service';

@Module({
  imports: [PrismaModule],
  controllers: [CatalogController, OptionGroupsController, ProductsController],
  providers: [
    CatalogRepository,
    OptionGroupRepository,
    ProductRepository,
    { provide: CATALOG_STORE, useExisting: CatalogRepository },
    { provide: OPTION_GROUP_STORE, useExisting: OptionGroupRepository },
    { provide: PRODUCT_STORE, useExisting: ProductRepository },
    ProductTypesService,
    CategoriesService,
    OptionGroupsService,
    ProductsService,
  ],
})
export class CatalogModule {}
