import {
  createModifierSchema,
  updateModifierSchema,
  modifierSchema,
  type Modifier,
} from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { patchJson, postJson } from '@/lib/api-client';

import { Editor } from './Editor';
import { Field } from './Field';
import { modifierGroups } from './data';
export function ModifierEditor({
  path,
  token,
  item,
}: {
  path: string;
  token: string;
  item?: Modifier;
}): ReactNode {
  const initial = item
    ? { name: item.name, priceDelta: item.priceDelta, isActive: item.isActive, sort: item.sort }
    : { name: '', priceDelta: 0, isActive: true };
  return (
    <Editor
      resource={modifierGroups}
      conflict="modifierLimit"
      action={item ? undefined : 'newModifier'}
      schema={item ? updateModifierSchema : createModifierSchema}
      initial={initial}
      submit={async (body) =>
        item
          ? patchJson(path + '/' + item.id, modifierSchema, { token, body })
          : postJson(path, modifierSchema, { token, body })
      }
    >
      <Field name="name" label="modifierName" />
      <Field name="priceDelta" label="priceDelta" type="number" />
      {item ? <Field name="sort" type="number" label="modifierOrder" /> : null}
      <Field name="isActive" label="enabled" type="checkbox" />
    </Editor>
  );
}
