import {
  updateModifierGroupSchema,
  modifierGroupSchema,
  type ModifierGroup,
} from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { patchJson } from '@/lib/api-client';

import { Editor } from './Editor';
import { ModifierEditor } from './ModifierEditor';
import { ModifierGroupFields } from './ModifierGroupFields';
import { modifierGroups } from './data';
export function ModifierGroupEditor({
  group,
  token,
}: {
  group: ModifierGroup;
  token: string;
}): ReactNode {
  const { id, modifiers, ...initial } = group;
  const path = modifierGroups + '/' + id;
  const shared = { path: path + '/modifiers', token };
  return (
    <section>
      <h2>{group.name}</h2>
      <Editor
        resource={modifierGroups}
        schema={updateModifierGroupSchema}
        initial={initial}
        submit={async (body) => patchJson(path, modifierGroupSchema, { token, body })}
      >
        <ModifierGroupFields />
      </Editor>
      {!modifiers.length ? <p>{t('modifierEmpty')}</p> : null}
      {modifiers.map((item) => (
        <ModifierEditor key={item.id} {...shared} item={item} />
      ))}
      <ModifierEditor {...shared} />
    </section>
  );
}
