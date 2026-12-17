import { movedKitchenItemSchema, type OrderItemStatus } from '@shopflow/contracts';
import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { useEffect } from 'react';

import { postJson, ApiRequestError } from './api-client';
import { API_PREFIX } from './api-constants';
const NOTICE_MS = 4000;
const CONFLICT = 409;
export function conflict(error: unknown): boolean {
  return error instanceof ApiRequestError && error.status === CONFLICT;
}
type Move = { items: { id: string; status: OrderItemStatus }[]; to: OrderItemStatus };
export function useMove(
  token: string,
  refresh: () => Promise<unknown>,
): UseMutationResult<void, Error, Move> {
  const mutation = useMutation({
    mutationFn: async ({ items, to }: Move) => {
      const results = await Promise.allSettled(
        items.map(({ id, status: from }) =>
          postJson(API_PREFIX + '/kitchen/items/' + id + '/status', movedKitchenItemSchema, {
            token,
            body: { from, to },
          }),
        ),
      );
      const failures = results.filter((r) => r.status === 'rejected');
      const failure = failures.find((r) => !conflict(r.reason)) ?? failures[0];
      if (failure) {
        throw failure.reason;
      }
    },
    onSettled: async () => {
      await refresh();
    },
  });

  const { error, reset } = mutation;
  useEffect(() => {
    if (!conflict(error)) {
      return;
    }
    const timer = setTimeout(reset, NOTICE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [error, reset]);
  return mutation;
}
