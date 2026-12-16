import { type InputHTMLAttributes, type ReactNode, useId } from 'react';

import { cx } from '@/lib/cx';

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> & {
  label: string;
  hint?: string;
  error?: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
  size?: 'md' | 'lg';
};

type FieldMessageProps = { id: string; hint?: string; error?: string };

function FieldMessage({ id, hint, error }: FieldMessageProps): ReactNode {
  const message = error ?? hint;
  if (!message) {
    return null;
  }
  return (
    <span id={id} className={error ? 'sf-error' : 'sf-hint'}>
      {message}
    </span>
  );
}

/** Single-line input with label, hint and error. The error replaces the hint. */
export function TextField(props: TextFieldProps): ReactNode {
  const { label, hint, error, prefix, suffix, size, id, ...rest } = props;
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const hasMessage = Boolean(error ?? hint);
  return (
    <div className="sf-field">
      <label className="sf-label" htmlFor={inputId}>
        {label}
      </label>
      <div className={cx('sf-control', size === 'lg' && 'sf-control-lg', error && 'is-invalid')}>
        {prefix ? <span className="sf-affix">{prefix}</span> : null}
        <input
          {...rest}
          id={inputId}
          className="sf-input"
          aria-invalid={error ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
        />
        {suffix ? <span className="sf-affix">{suffix}</span> : null}
      </div>
      <FieldMessage id={messageId} hint={hint} error={error} />
    </div>
  );
}
