import {
  categorySchema,
  createCategorySchema,
  updateCategorySchema,
  type Category,
  type CreateCategory,
  type UpdateCategory,
} from '@shopflow/contracts';

import { patchJson, postJson } from '@/lib/api-client';
import { CATEGORIES_PATH } from '@/lib/catalog-api';

export function createCategory(token: string, input: CreateCategory): Promise<Category> {
  const body = createCategorySchema.parse(input);
  return postJson(CATEGORIES_PATH, categorySchema, { token, body });
}

export function updateCategory(
  token: string,
  id: string,
  input: UpdateCategory,
): Promise<Category> {
  const body = updateCategorySchema.parse(input);
  return patchJson(`${CATEGORIES_PATH}/${id}`, categorySchema, { token, body });
}
