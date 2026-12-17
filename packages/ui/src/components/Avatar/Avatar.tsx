import type { ReactNode } from 'react';

import { initials } from '@/lib/initials';

export type AvatarProps = { name: string; size?: number };

export function Avatar({ name, size }: AvatarProps): ReactNode {
  return (
    <span className="sf-avatar" role="img" aria-label={name} style={{ width: size }}>
      <span>{initials(name)}</span>
    </span>
  );
}
