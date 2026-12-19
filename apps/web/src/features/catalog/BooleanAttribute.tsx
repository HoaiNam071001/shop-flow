import { Checkbox, type CheckboxProps } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

type Props = CheckboxProps & { error?: string; hint?: string };

export function BooleanAttribute({ error, hint, ...input }: Props): ReactNode {
  const id = useId();
  const message = error ?? hint;
  return (
    <div className="sf-field">
      <Checkbox
        {...input}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? id : undefined}
      />
      {message ? (
        <span id={id} className={error ? 'sf-error' : 'sf-hint'}>
          {message}
        </span>
      ) : null}
    </div>
  );
}
