import { useState } from 'react';

import type { PriceNotice } from './PriceNotices';

export function usePriceNotice(): { notice?: PriceNotice; notify: (text: string) => void } {
  const [notice, setNotice] = useState<PriceNotice>();
  function notify(text: string): void {
    setNotice((before) => ({ text, id: (before?.id ?? 0) + 1 }));
  }
  return { notice, notify };
}
