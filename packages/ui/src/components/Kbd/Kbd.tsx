import type { ReactNode } from 'react';

export type KbdProps = { children: ReactNode };

export function Kbd({ children }: KbdProps): ReactNode {
  return <kbd className="sf-kbd sf-num">{children}</kbd>;
}
