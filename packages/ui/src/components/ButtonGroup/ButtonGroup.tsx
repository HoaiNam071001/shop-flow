import type { ReactNode } from 'react';

export type ButtonGroupProps = { label: string; children: ReactNode };

export function ButtonGroup({ label, children }: ButtonGroupProps): ReactNode {
  return (
    <div role="group" aria-label={label} className="sf-group">
      {children}
    </div>
  );
}
