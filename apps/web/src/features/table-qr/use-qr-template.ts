import { useState } from 'react';

import { loadQrTemplate, saveQrTemplate, type QrTemplate } from './qr-template';

/** The print template of one branch, kept in this browser and restored on the next visit. */
export function useQrTemplate(
  branchId: string,
  defaults: QrTemplate,
): [QrTemplate, (change: Partial<QrTemplate>) => void] {
  const [template, setTemplate] = useState(() => loadQrTemplate(branchId, defaults));
  const update = (change: Partial<QrTemplate>): void => {
    const next = { ...template, ...change };
    setTemplate(next);
    saveQrTemplate(branchId, next);
  };
  return [template, update];
}
