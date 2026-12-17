import { useId, type ReactNode, type CSSProperties } from 'react';
export type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  style?: CSSProperties;
};
type Attributes = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean };
export function Field({
  label,
  id,
  hint,
  error,
  style,
  children,
}: FieldProps & { children: (attributes: Attributes) => ReactNode }): ReactNode {
  const auto = useId();
  const input = id ?? auto;
  const message = [error, hint].find((text) => text !== undefined && text !== '');
  const description = message ? input + '-message' : undefined;
  return (
    <div className="sf-field" style={style}>
      <label className="sf-label" htmlFor={input}>
        {label}
      </label>
      {children({
        id: input,
        'aria-describedby': description,
        'aria-invalid': error ? true : undefined,
      })}
      {message ? (
        <span id={description} className={error ? 'sf-error' : 'sf-hint'}>
          {message}
        </span>
      ) : null}
    </div>
  );
}
