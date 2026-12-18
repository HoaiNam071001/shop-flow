import { type ReactNode, useEffect } from 'react';

import { replaceRoute } from './routes';

/** Replaces the current address. Navigation is the external system this effect syncs with. */
export function Redirect({ to }: { to: string }): ReactNode {
  useEffect(() => {
    replaceRoute(to);
  }, [to]);
  return null;
}
