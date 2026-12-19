import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  CATEGORY_MAX_COUNT,
  CATEGORY_MAX_DEPTH,
  ERROR_CODES,
  type Category,
  type CreateCategory,
  type ErrorCode,
  type UpdateCategory,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { CATALOG_STORE } from './catalog.constants';
import { type CatalogStore } from './catalog.types';
import { indexCategories, isInSubtree, levelOf, subtreeHeight } from './category-tree';

const notFound = (message: string): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, message, { status: HttpStatus.NOT_FOUND });

const conflict = (code: ErrorCode, message: string): AppError =>
  new AppError(code, message, { status: HttpStatus.CONFLICT });

const tooDeep = (): AppError =>
  conflict(ERROR_CODES.CATEGORY_DEPTH_EXCEEDED, 'Categories are nested too deeply');

function assertNameAvailable(
  all: readonly Category[],
  candidate: { id?: string; name: string; parentId: string | null },
): void {
  const duplicate = all.some(
    (row) =>
      row.id !== candidate.id && row.parentId === candidate.parentId && row.name === candidate.name,
  );
  if (duplicate) {
    throw conflict(ERROR_CODES.CATEGORY_DUPLICATE_NAME, 'A sibling category already has this name');
  }
}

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
      throw conflict(ERROR_CODES.CATEGORY_LIMIT_REACHED, 'Too many categories');
    }
    if (input.parentId !== null) {
      const index = indexCategories(all);
      if (!index.has(input.parentId)) {
        throw notFound('Parent category not found');
      }
      if (levelOf(index, input.parentId) + 1 > CATEGORY_MAX_DEPTH) {
        throw tooDeep();
      }
    }
    assertNameAvailable(all, input);
    return this.store.createCategory(organizationId, input);
  }

  async update(organizationId: string, id: string, input: UpdateCategory): Promise<Category> {
    const all = await this.store.listCategories(organizationId);
    const current = all.find((category) => category.id === id);
    if (!current) {
      throw notFound('Category not found');
    }
    if (input.parentId !== undefined) {
      this.assertCanMove(all, id, input.parentId);
    }
    const { name = current.name, parentId = current.parentId } = input;
    if (name !== current.name || parentId !== current.parentId) {
      assertNameAvailable(all, { id, name, parentId });
    }
    const updated = await this.store.updateCategory(organizationId, id, input);
    if (!updated) {
      throw notFound('Category not found');
    }
    return updated;
  }

  private assertCanMove(all: Category[], id: string, parentId: string | null): void {
    if (parentId === null) {
      return;
    }
    const index = indexCategories(all);
    if (!index.has(parentId)) {
      throw notFound('Parent category not found');
    }
    if (isInSubtree(index, id, parentId)) {
      throw conflict(ERROR_CODES.CATEGORY_CYCLE, 'A category cannot be moved under itself');
    }
    if (levelOf(index, parentId) + 1 + subtreeHeight(all, id) > CATEGORY_MAX_DEPTH) {
      throw tooDeep();
    }
  }
}
