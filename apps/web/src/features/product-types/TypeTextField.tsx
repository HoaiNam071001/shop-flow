import { CATALOG_NAME_MAX_LENGTH } from '@shopflow/contracts';
import { TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { type FieldPathByValue, useController, useFormContext } from 'react-hook-form';

import { t, type MessageKey } from '@/i18n';

import { CATALOG_KEY_MAX, type TypeForm } from './type-form';

type Props = {
  name: FieldPathByValue<TypeForm, string>;
  label: MessageKey;
  kind?: 'key';
  readOnly?: boolean;
  hint?: string;
};

export function TypeTextField({ name, label, kind, readOnly, hint }: Props): ReactNode {
  const { control } = useFormContext<TypeForm>();
  const { field, fieldState } = useController({ control, name });
  return (
    <TextField
      {...field}
      label={t(label)}
      error={fieldState.error?.message}
      hint={hint}
      required
      readOnly={readOnly}
      autoComplete="off"
      spellCheck={kind === 'key' ? false : undefined}
      maxLength={kind === 'key' ? CATALOG_KEY_MAX : CATALOG_NAME_MAX_LENGTH}
    />
  );
}
