import { Module } from '@nestjs/common';

import { PrismaModule } from '@/prisma/prisma.module';

import { CATALOG_STORE } from './catalog.constants';
import { CatalogController } from './catalog.controller';
import { CatalogRepository } from './catalog.repository';
import { CategoriesService } from './categories.service';
import { ProductTypesService } from './product-types.service';

@Module({
  imports: [PrismaModule],
  controllers: [CatalogController],
  providers: [
    CatalogRepository,
    { provide: CATALOG_STORE, useExisting: CatalogRepository },
    ProductTypesService,
    CategoriesService,
  ],
})
export class CatalogModule {}
