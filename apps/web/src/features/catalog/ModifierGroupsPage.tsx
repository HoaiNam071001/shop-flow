import { createModifierGroupSchema, modifierGroupSchema } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { postJson } from '@/lib/api-client';

import { Editor } from './Editor';
import { ModifierGroupEditor } from './ModifierGroupEditor';
import { ModifierGroupFields } from './ModifierGroupFields';
import { modifierGroups, useModifierGroups, type Access } from './data';

export function ModifierGroupsPage(access: Access): ReactNode {
  const query = useModifierGroups(access);
  if (query.isPending) {
    return <p>{t('loading')}</p>;
  }
  if (query.isError) {
    return <p role="alert">{t('failed')}</p>;
  }
  return (
    <>
      <h1>{t('modifierGroups')}</h1>
      <Editor
        resource={modifierGroups}
        schema={createModifierGroupSchema}
        initial={{ name: '', minSelect: 0, maxSelect: 1, isActive: true, sort: 0 }}
        action="newModifierGroup"
        submit={async (body) =>
          postJson(modifierGroups, modifierGroupSchema, { token: access.token, body })
        }
      >
        <ModifierGroupFields />
      </Editor>
      {!query.data.length ? <p>{t('noRecords')}</p> : null}
      {query.data.map((group) => (
        <ModifierGroupEditor key={group.id} group={group} token={access.token} />
      ))}
    </>
  );
}
