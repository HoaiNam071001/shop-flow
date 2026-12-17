import { TextField } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { useController, type Control } from 'react-hook-form';

import { t } from '@/i18n';

import type { AttributeFieldDescriptor, Attributes } from './attribute-fields';

type Props = { definition: AttributeFieldDescriptor; control: Control<Attributes> };

function useBinding({ definition, control }: Props) {
  const { key, required, deprecated } = definition;
  const {
    field: { value, ...input },
    fieldState,
  } = useController({ name: key, control });
  const label = required
    ? t('catalog.required').replace('{label}', () => definition.label)
    : definition.label;
  const error = fieldState.invalid ? t('catalog.invalid') : undefined;
  const hint = deprecated ? t('catalog.retired') : undefined;
  const current = typeof value === 'string' || typeof value === 'number' ? value : '';
  return { input, value, label, error, hint, current };
}

export function AttributeField({ definition, control }: Props): ReactNode {
  const id = useId();
  const { required, deprecated, options, control: type } = definition;
  const { input, value, label, error, hint, current } = useBinding({ definition, control });
  if (type !== 'select' && type !== 'checkbox') {
    const textProps = { ...input, type, label, value: current, required, error, hint };
    return <TextField {...textProps} readOnly={deprecated} />;
  }
  const message = error ?? hint;
  const messageId = `${id}-message`;
  const props = {
    ...input,
    id,
    disabled: deprecated,
    'aria-invalid': error !== undefined,
    'aria-describedby': message ? messageId : undefined,
  };
  return (
    <div className="sf-field">
      <label className="sf-label" htmlFor={id}>
        {label}
      </label>
      {type === 'checkbox' ? (
        <input {...props} type="checkbox" checked={value === true} aria-required={required} />
      ) : (
        <select {...props} className="sf-control" required={required} value={current}>
          <option value="">{t('catalog.choose')}</option>
          {options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
      {message ? (
        <span id={messageId} className={error ? 'sf-error' : 'sf-hint'}>
          {message}
        </span>
      ) : null}
    </div>
  );
}
