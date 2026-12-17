import {
  optionGroupPageSchema,
  createOptionGroupSchema,
  optionGroupSchema,
} from '@shopflow/contracts';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { postJson } from '@/lib/api-client';

import { Editor } from './Editor';
import { Field } from './Field';
import { GroupEditor } from './GroupEditor';
import { all, groups, type Access } from './data';
export function OptionGroupsPage({ token, userId }: Access): ReactNode {
  const query = useQuery({
    queryKey: [groups, userId],
    queryFn: ({ signal }) => all(groups, optionGroupPageSchema, { token, signal }),
  });
  if (query.isPending) {
    return <p>{t('loading')}</p>;
  }
  if (query.isError) {
    return <p role="alert">{t('failed')}</p>;
  }
  return (
    <>
      <h1>{t('groups')}</h1>
      <Editor
        resource={groups}
        conflict="keyConflict"
        schema={createOptionGroupSchema}
        initial={{ key: '', name: '', values: [{ key: '', label: '' }] }}
        action="newGroup"
        submit={async (body) => postJson(groups, optionGroupSchema, { token, body })}
      >
        <Field name="key" label="groupKey" />
        <Field name="name" label="recordName" />
        <Field name="values.0.key" label="valueKey" />
        <Field name="values.0.label" label="valueName" />
      </Editor>
      {!query.data.length ? <p>{t('noRecords')}</p> : null}
      {query.data.map((group) => (
        <GroupEditor key={group.id} group={group} token={token} />
      ))}
    </>
  );
}
