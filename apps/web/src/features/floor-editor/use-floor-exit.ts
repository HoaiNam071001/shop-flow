import { useState } from 'react';

import { ROUTES } from '@/app/routes';
import { useRouteLeave } from '@/lib/use-route-leave';

type Exit = {
  pending: boolean;
  run: (action: () => void) => void;
  stay: () => void;
  discard: () => void;
};

export function useFloorExit(dirty: boolean, saving: boolean): Exit {
  const route = useRouteLeave(ROUTES.floorEditor, dirty, saving);
  const [pending, setPending] = useState<{ action: () => void }>();
  return {
    pending: Boolean(pending ?? route.destination),
    run: (action) => {
      if (saving) {
        return;
      }
      if (dirty) {
        setPending({ action });
      } else {
        action();
      }
    },
    stay: () => {
      setPending(undefined);
      route.setDestination();
    },
    discard: () => {
      if (pending) {
        setPending(undefined);
        pending.action();
      } else if (route.destination !== undefined) {
        route.leave(route.destination);
      }
    },
  };
}
