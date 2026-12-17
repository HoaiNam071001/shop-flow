import {
  categorySchema,
  createCategorySchema,
  updateCategorySchema,
  type Category,
} from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { postJson, patchJson } from '@/lib/api-client';

import { Editor } from './Editor';
import { Field } from './Field';
import { categories } from './data';
type Props = { rows: Category[]; token: string; row?: Category };
const create = createCategorySchema
  .pick({ name: true, parentId: true })
  .extend({ parentId: categorySchema.shape.parentId });
export function CategoryEditor({ rows, token, row }: Props): ReactNode {
  const fields = (
    <>
      <Field name="name" label="recordName" />
      <Field name="parentId" label="parent">
        <option value="">{t('rootCategory')}</option>
        {rows
          .filter((r) => r.id !== row?.id)
          .map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
      </Field>
    </>
  );
  const shared = { resource: categories, conflict: 'categoryConflict' } as const;
  if (!row) {
    return (
      <Editor
        {...shared}
        schema={create}
        initial={{ name: '', parentId: null }}
        action="newCategory"
        submit={async (body) => postJson(categories, categorySchema, { token, body })}
      >
        {fields}
      </Editor>
    );
  }
  const { name, parentId, isActive } = row;
  return (
    <Editor
      {...shared}
      schema={updateCategorySchema}
      initial={{ name, parentId, isActive }}
      submit={async (body) => patchJson(`${categories}/${row.id}`, categorySchema, { token, body })}
    >
      {fields}
      <Field name="isActive" label="enabled" type="checkbox" />
    </Editor>
  );
}
