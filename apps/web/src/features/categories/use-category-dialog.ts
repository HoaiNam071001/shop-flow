import { zodResolver } from '@hookform/resolvers/zod';
import {
  createCategorySchema,
  updateCategorySchema,
  categorySchema,
  type Category,
} from '@shopflow/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';

import { t, type MessageKey } from '@/i18n';
import { categoriesKey, type CategoriesCaller } from '@/lib/categories-query';

import { createCategory, updateCategory } from './categories-api';
import { saveError } from './category-errors';
import type { CategoryTree } from './category-tree';

const formSchema = z.object({
  name: createCategorySchema.shape.name,
  parentId: categorySchema.shape.parentId,
  isActive: updateCategorySchema.shape.isActive.unwrap(),
});

type CategoryForm = z.infer<typeof formSchema>;
type DialogWrite = { kind: 'save'; form: CategoryForm } | { kind: 'toggle'; row: Category };
export type CategoryDialogProps = {
  caller: CategoriesCaller;
  row?: Category;
  manage: boolean;
  tree: CategoryTree;
  onClose: () => void;
  onSaved: (row: Category, notice: MessageKey) => void;
};

export type CategoryDialogState = {
  form: UseFormReturn<CategoryForm>;
  created?: Category;
  busy: boolean;
  error?: string;
  submit: (values: CategoryForm) => void;
  toggle: () => void;
  close: () => void;
};

function nextSort(tree: CategoryTree, parentId: string | null): number {
  const siblings = tree.children.get(parentId) ?? [];
  return 1 + Math.max(-1, ...siblings.map(({ sort }) => sort));
}

function noticeFor(job: DialogWrite, editing: boolean): MessageKey {
  if (job.kind === 'toggle') {
    return job.row.isActive ? 'categories.stopped' : 'categories.resumed';
  }
  return editing ? 'categories.saved' : 'categories.created';
}

export function useCategoryDialog(props: CategoryDialogProps): CategoryDialogState {
  const { caller, row, manage, onSaved, onClose } = props;
  const client = useQueryClient();
  const [created, setCreated] = useState<Category>();
  const locked = useRef(false);
  const form = useCategoryForm(row);

  const mutation = useMutation({
    mutationFn: (job: DialogWrite) => write(props, job, created, setCreated),
    onSettled: () => client.invalidateQueries({ queryKey: categoriesKey(caller.userId) }),
  });
  function run(job: DialogWrite): void {
    if (manage && !locked.current) {
      locked.current = true;
      mutation.mutate(job, {
        onSuccess: (saved) => {
          onSaved(saved, noticeFor(job, row !== undefined));
        },
        onSettled: () => {
          locked.current = false;
        },
      });
    }
  }
  return {
    form,
    created,
    busy: mutation.isPending,
    error: mutation.error ? dialogError(mutation.error, created) : undefined,
    submit: (values) => {
      run({ kind: 'save', form: values });
    },
    toggle: () => {
      if (row) {
        run({ kind: 'toggle', row });
      }
    },
    close: () => {
      if (!locked.current) {
        onClose();
      }
    },
  };
}

function dialogError(error: Error, created?: Category): string {
  return created ? t('categories.partialCreate') : saveError(error);
}

function useCategoryForm(row?: Category): UseFormReturn<CategoryForm> {
  return useForm<CategoryForm>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur',
    defaultValues: {
      name: row?.name ?? '',
      parentId: row?.parentId ?? null,
      isActive: row?.isActive ?? true,
    },
  });
}

async function write(
  { caller, row, tree }: CategoryDialogProps,
  job: DialogWrite,
  created: Category | undefined,
  setCreated: (row: Category) => void,
): Promise<Category> {
  if (job.kind === 'toggle') {
    return updateCategory(caller.token, job.row.id, { isActive: !job.row.isActive });
  }
  const { form: values } = job;
  const existing = row ?? created;
  if (existing) {
    return updateCategory(caller.token, existing.id, values);
  }
  const { name, parentId, isActive } = values;
  const added = await createCategory(caller.token, {
    name,
    parentId,
    sort: nextSort(tree, parentId),
  });
  if (isActive) {
    return added;
  }
  setCreated(added);
  return updateCategory(caller.token, added.id, { isActive });
}
