import type { ReactNode } from 'react';

import { Field } from './Field';
export function ModifierGroupFields(): ReactNode {
  return (
    <>
      <Field name="name" label="recordName" />
      <Field name="minSelect" type="number" label="minSelect" />
      <Field name="maxSelect" type="number" label="maxSelect" />
      <Field name="sort" type="number" label="modifierOrder" />
      <Field name="isActive" type="checkbox" label="enabled" />
    </>
  );
}
