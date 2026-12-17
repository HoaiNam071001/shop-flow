import {
  updateOptionGroupSchema,
  optionGroupSchema,
  optionValueInputSchema,
  optionValueSchema,
  updateOptionValueSchema,
  type OptionGroup,
} from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { postJson, patchJson } from '@/lib/api-client';

import { Editor } from './Editor';
import { Field } from './Field';
import { groups } from './data';
export function GroupEditor({ group, token }: { group: OptionGroup; token: string }): ReactNode {
  const path = `${groups}/${group.id}`;
  const values = path + '/values';
  const shared = { resource: groups, conflict: 'keyConflict' } as const;
  return (
    <section>
      <h2>
        {group.name} <small>{group.key}</small>
      </h2>
      <Editor
        {...shared}
        schema={updateOptionGroupSchema}
        initial={{ name: group.name }}
        submit={async (body) => patchJson(path, optionGroupSchema, { token, body })}
      >
        <Field name="name" label="recordName" />
      </Editor>
      {group.values.map(({ id, key, label, deprecated }) => (
        <Editor
          key={id}
          {...shared}
          schema={updateOptionValueSchema}
          initial={{ label, deprecated }}
          submit={async (body) => patchJson(`${values}/${id}`, optionValueSchema, { token, body })}
        >
          <strong>{key}</strong>
          <Field name="label" label="valueName" />
          <Field type="checkbox" name="deprecated" label="retired" />
        </Editor>
      ))}
      <Editor
        {...shared}
        action="newValue"
        schema={optionValueInputSchema}
        initial={{ key: '', label: '' }}
        submit={async (body) => postJson(values, optionValueSchema, { token, body })}
      >
        <Field name="key" label="valueKey" />
        <Field name="label" label="valueName" />
      </Editor>
    </section>
  );
}
