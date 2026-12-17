import type { ReactNode } from 'react';

export type SpinnerProps = {
  size?: number;
  label: string;
};

export function Spinner({ size, label }: SpinnerProps): ReactNode {
  return (
    <span className="sf-spinner" role="status" aria-label={label}>
      <span className="sf-spin" aria-hidden="true" style={{ width: size, height: size }} />
    </span>
  );
}
