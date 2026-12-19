import type { Category } from '@shopflow/contracts';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { t, type MessageKey } from '@/i18n';
import { useCategories, type CategoriesCaller } from '@/lib/categories-query';

import { moveError, moveRequestError } from './category-errors';
import {
  buildTree,
  planMove,
  type CategoryMove,
  type CategoryTree,
  type MovePlan,
} from './category-tree';
import { useCategoryOrder } from './use-category-order';
import { useCategoryTreeView } from './use-category-tree-view';

type Notice = { id: number; text: string; tone: 'success' | 'danger' };
const EMPTY: readonly Category[] = [];

type CategoryScreenState = {
  list: ReturnType<typeof useCategories>;
  tree: ReturnType<typeof buildTree>;
  view: ReturnType<typeof useCategoryTreeView>;
  editing?: { row?: Category };
  setEditing: (editing?: { row?: Category }) => void;
  notice?: Notice;
  busy: boolean;
  move: (move: CategoryMove, button?: HTMLButtonElement) => void;
  saved: (row: Category, notice: MessageKey) => void;
};

type ReorderContext = {
  caller: CategoriesCaller;
  tree: CategoryTree;
  categories: readonly Category[];
  notify: (text: string, tone?: Notice['tone']) => void;
};

function useReorder({ caller, tree, categories, notify }: ReorderContext) {
  const order = useCategoryOrder(caller);
  const locked = useRef(false);
  const focus = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (focus.current?.isConnected && document.activeElement === document.body) {
      focus.current.focus();
    }
    if (!order.isPending) {
      focus.current = null;
    }
  }, [tree, order.isPending]);

  function save(plan: Exclude<MovePlan, { error: unknown }>, button?: HTMLButtonElement): void {
    if (locked.current || plan.changes.length === 0) {
      return;
    }
    focus.current = button ?? null;
    locked.current = true;
    order.mutate(
      { changes: plan.changes, original: categories },
      {
        onSuccess: () => {
          notify(t('categories.moved'));
        },
        onError: (error) => {
          notify(moveRequestError(error), 'danger');
        },
        onSettled: () => {
          locked.current = false;
        },
      },
    );
  }

  return { busy: order.isPending, save };
}

export function useCategoriesScreen(
  caller: CategoriesCaller,
  manage: boolean,
): CategoryScreenState {
  const list = useCategories(caller);
  const categories = list.data ?? EMPTY;
  const tree = useMemo(() => buildTree(categories), [categories]);
  const view = useCategoryTreeView(tree);
  const [editing, setEditing] = useState<{ row?: Category }>();
  const [notice, setNotice] = useState<Notice>();
  function notify(text: string, tone: Notice['tone'] = 'success'): void {
    setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, text, tone }));
  }

  const reorder = useReorder({ caller, tree, categories, notify });

  function move(intent: CategoryMove, button?: HTMLButtonElement): void {
    if (!manage || editing || list.isError || reorder.busy) {
      return;
    }
    const plan = planMove(tree, intent);
    if ('error' in plan) {
      notify(moveError(plan.error), 'danger');
      return;
    }
    if (plan.open !== undefined) {
      view.openBranch(plan.open);
    }
    reorder.save(plan, button);
  }

  function saved(row: Category, message: MessageKey): void {
    if (row.parentId !== null) {
      view.openBranch(row.parentId);
    }
    setEditing(undefined);
    notify(t(message));
  }

  return { list, tree, view, editing, setEditing, notice, move, saved, busy: reorder.busy };
}
