import { useMemo, type ReactNode } from 'react';

import { qrModules } from '@/lib/qr-matrix';

type Props = { text: string; label: string };

/** A QR code drawn as one path, so it prints sharp at any size. */
export function QrSvg({ text, label }: Props): ReactNode {
  const { size, dark } = useMemo(() => qrModules(text), [text]);
  const path = dark.map(([x, y]) => `M${String(x)} ${String(y)}h1v1h-1z`).join('');
  return (
    <svg
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}
