import {
  attributeDefinitionSchema,
  ERROR_CODES,
  productTypePageSchema,
  productTypeSchema,
  type AttributeDefinition,
  type AttributeDefinitionInput,
  type CreateProductType,
  type ProductType,
  type ProductTypePage,
  type UpdateAttributeDefinition,
  type UpdateProductType,
} from '@shopflow/contracts';
import { useInfiniteQuery } from '@tanstack/react-query';

import { ApiRequestError, getJson, patchJson, postJson } from '@/lib/api-client';
import { PRODUCT_TYPES_PATH } from '@/lib/catalog-api';

export type Caller = { token: string; userId: string };

const typePath = (id: string): string => `${PRODUCT_TYPES_PATH}/${id}`;
const attributesPath = (id: string): string => `${typePath(id)}/attributes`;

function pagePath(cursor: string | null): string {
  return cursor === null
    ? PRODUCT_TYPES_PATH
    : `${PRODUCT_TYPES_PATH}?${new URLSearchParams({ cursor }).toString()}`;
}

/** Filters are local because the endpoint accepts only cursor pagination. */
export function useProductTypes({
  token,
  userId,
}: Caller): ReturnType<typeof useInfiniteQuery<ProductTypePage>> {
  return useInfiniteQuery({
    queryKey: [PRODUCT_TYPES_PATH, userId],
    queryFn: ({ pageParam, signal }: { pageParam: string | null; signal: AbortSignal }) =>
      getJson(pagePath(pageParam), productTypePageSchema, {
        token,
        signal,
      }),
    initialPageParam: null,
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function createType(token: string, body: CreateProductType): Promise<ProductType> {
  return postJson(PRODUCT_TYPES_PATH, productTypeSchema, { token, body });
}

export function updateType(
  token: string,
  id: string,
  body: UpdateProductType,
): Promise<ProductType> {
  return patchJson(typePath(id), productTypeSchema, { token, body });
}

export function addAttribute(
  token: string,
  id: string,
  body: AttributeDefinitionInput,
): Promise<AttributeDefinition> {
  return postJson(attributesPath(id), attributeDefinitionSchema, { token, body });
}

export function updateAttribute(
  token: string,
  id: string,
  attributeId: string,
  body: UpdateAttributeDefinition,
): Promise<AttributeDefinition> {
  return patchJson(`${attributesPath(id)}/${attributeId}`, attributeDefinitionSchema, {
    token,
    body,
  });
}

const CONFLICT_STATUS = 409;

export function isConflict(error: unknown): boolean {
  return (
    error instanceof ApiRequestError &&
    (error.code === ERROR_CODES.CONFLICT || error.status === CONFLICT_STATUS)
  );
}
