import type { ReactNode } from 'react';

type Props = { link: { href: string; label: string }; children?: ReactNode };

export function SettingsLink({ link, children }: Props): ReactNode {
  return (
    <a href={link.href} target="_blank" rel="noopener noreferrer">
      {children ?? link.label}
    </a>
  );
}
