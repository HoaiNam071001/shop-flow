import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  CATEGORY_MAX_COUNT,
  CATEGORY_MAX_DEPTH,
  ERROR_CODES,
  type Category,
  type CreateCategory,
  type UpdateCategory,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { CATALOG_STORE } from './catalog.constants';
import { type CatalogStore } from './catalog.types';
import { indexCategories, isInSubtree, levelOf, subtreeHeight } from './category-tree';

const rejected = (
  code: typeof ERROR_CODES.NOT_FOUND | typeof ERROR_CODES.CONFLICT,
  message: string,
): AppError =>
  new AppError(code, message, {
    status: code === ERROR_CODES.NOT_FOUND ? HttpStatus.NOT_FOUND : HttpStatus.CONFLICT,
  });

@Injectable()
export class CategoriesService {
  constructor(@Inject(CATALOG_STORE) private readonly store: CatalogStore) {}

  /** The whole tree as a flat list, ordered by `sort` then name. At most CATEGORY_MAX_COUNT rows. */
  list(organizationId: string): Promise<Category[]> {
    return this.store.listCategories(organizationId);
  }

  async create(organizationId: string, input: CreateCategory): Promise<Category> {
    const all = await this.store.listCategories(organizationId);
    if (all.length >= CATEGORY_MAX_COUNT) {
      throw rejected(ERROR_CODES.CONFLICT, 'Too many categories');
    }
    if (input.parentId !== null) {
      const index = indexCategories(all);
      if (!index.has(input.parentId)) {
        throw rejected(ERROR_CODES.NOT_FOUND, 'Parent category not found');
      }
      if (levelOf(index, input.parentId) + 1 > CATEGORY_MAX_DEPTH) {
        throw rejected(ERROR_CODES.CONFLICT, 'Categories are nested too deeply');
      }
    }
    return this.store.createCategory(organizationId, input);
  }

  async update(organizationId: string, id: string, input: UpdateCategory): Promise<Category> {
    const all = await this.store.listCategories(organizationId);
    if (!all.some((category) => category.id === id)) {
      throw rejected(ERROR_CODES.NOT_FOUND, 'Category not found');
    }
    if (input.parentId !== undefined) {
      this.assertCanMove(all, id, input.parentId);
    }
    const updated = await this.store.updateCategory(organizationId, id, input);
    if (!updated) {
      throw rejected(ERROR_CODES.NOT_FOUND, 'Category not found');
    }
    return updated;
  }

  private assertCanMove(all: Category[], id: string, parentId: string | null): void {
    if (parentId === null) {
      return;
    }
    const index = indexCategories(all);
    if (!index.has(parentId)) {
      throw rejected(ERROR_CODES.NOT_FOUND, 'Parent category not found');
    }
    if (isInSubtree(index, id, parentId)) {
      throw rejected(ERROR_CODES.CONFLICT, 'A category cannot be moved under itself');
    }
    if (levelOf(index, parentId) + 1 + subtreeHeight(all, id) > CATEGORY_MAX_DEPTH) {
      throw rejected(ERROR_CODES.CONFLICT, 'Categories are nested too deeply');
    }
  }
}
