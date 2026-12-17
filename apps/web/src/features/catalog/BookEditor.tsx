import { priceBookSchema, type PriceBook } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { postJson, patchJson } from '@/lib/api-client';

import { Editor } from './Editor';
import { Field } from './Field';
import { books, bookPath, defaults, bookForm, editForm } from './prices';
type Props = { book?: PriceBook; branches: string[]; token: string };
export function BookEditor({ book, branches, token }: Props): ReactNode {
  const fields = (
    <>
      <Field name="name" label="recordName" />
      <Field name="branchId" label="branch">
        <option value="">{t('allBranches')}</option>
        {branches.map((id) => (
          <option key={id} value={id}>
            {id}
          </option>
        ))}
      </Field>
      <Field name="validFrom" label="starts" type="datetime-local" />
      <Field name="validTo" label="ends" type="datetime-local" />
      <Field name="priority" label="priority" type="number" />
      <Field name="isActive" label="enabled" type="checkbox" />
    </>
  );
  if (book) {
    return (
      <Editor
        resource={books}
        initial={defaults(book)}
        schema={editForm}
        submit={async (body) => patchJson(bookPath(book.id), priceBookSchema, { token, body })}
      >
        {fields}
      </Editor>
    );
  }
  return (
    <Editor
      resource={books}
      initial={defaults()}
      schema={bookForm}
      action="newBook"
      submit={async (body) => postJson(books, priceBookSchema, { token, body })}
    >
      {fields}
    </Editor>
  );
}
