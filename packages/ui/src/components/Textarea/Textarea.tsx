import type { ReactNode, TextareaHTMLAttributes } from 'react';

import { Field, type FieldProps } from '@/components/Field';
import { cx } from '@/lib/cx';
const defaultRows = 3;
export type TextareaProps = FieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size' | 'children' | 'multiple'>;
export function Textarea({
  id,
  label,
  style,
  hint,
  error,
  className,
  ...rest
}: TextareaProps): ReactNode {
  return (
    <Field {...{ id, label, style, hint, error }}>
      {(attributes) => (
        <div className={cx('sf-control sf-textarea', error && 'is-invalid')}>
          <textarea
            rows={defaultRows}
            {...rest}
            {...attributes}
            className={cx('sf-input', className)}
          />
        </div>
      )}
    </Field>
  );
}
