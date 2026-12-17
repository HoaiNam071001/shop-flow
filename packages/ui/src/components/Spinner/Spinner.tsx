import type { ReactNode } from 'react';

export type SpinnerProps = {
  size?: number;
  label: string;
};

export function Spinner({ size, label }: SpinnerProps): ReactNode {
  return (
    <span className="sf-spinner" role="status">
      <span className="sf-spin" aria-hidden="true" style={{ width: size, height: size }} />
      <span className="sf-visually-hidden">{label}</span>
    </span>
  );
}
