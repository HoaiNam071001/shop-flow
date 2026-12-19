import { CATALOG_NAME_MAX_LENGTH } from '@shopflow/contracts';
import { Alert, Checkbox, Select, TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { Controller } from 'react-hook-form';

import { t, tf } from '@/i18n';

import styles from './categories.module.css';
import { flattenTree, parentProblem, type CategoryTree } from './category-tree';
import type { CategoryDialogState } from './use-category-dialog';

type Props = { tree: CategoryTree; dialog: CategoryDialogState; self?: string; disabled: boolean };
type ParentOptions = { label: string; value: string; disabled?: boolean }[];

function parentOptions(tree: CategoryTree, self?: string): ParentOptions {
  const rows = flattenTree(tree, { open: () => true });
  return [
    { label: t('categories.root'), value: '' },
    ...rows.map(({ category, depth }) => ({
      label: tf('categories.parentOption', {
        indent: t('categories.parentIndent').repeat(depth - 1),
        name: category.name,
      }),
      value: category.id,
      disabled: parentProblem(tree, category.id, self) !== undefined,
    })),
  ];
}

function nameError(error?: string): string | undefined {
  if (error === undefined) {
    return undefined;
  }
  return error === 'too_big'
    ? tf('categories.nameTooLong', { length: CATALOG_NAME_MAX_LENGTH })
    : t('categories.nameRequired');
}

export function CategoryDialogFields({ tree, dialog, self, disabled }: Props): ReactNode {
  const { form, error } = dialog;
  return (
    <fieldset className={styles.fields} disabled={disabled}>
      <TextField
        {...form.register('name')}
        label={t('categories.name')}
        error={nameError(form.formState.errors.name?.type)}
        maxLength={CATALOG_NAME_MAX_LENGTH}
        required
        size="lg"
      />
      <Controller
        control={form.control}
        name="parentId"
        render={({ field }) => (
          <Select
            {...field}
            label={t('categories.parent')}
            hint={t('categories.parentHint')}
            size="lg"
            value={field.value ?? ''}
            options={parentOptions(tree, self)}
            onChange={(event) => {
              field.onChange(event.currentTarget.value || null);
            }}
          />
        )}
      />
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Checkbox {...form.register('isActive')} label={t('categories.activeHint')} />
    </fieldset>
  );
}
