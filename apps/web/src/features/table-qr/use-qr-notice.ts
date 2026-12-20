import { useState } from 'react';

export type QrNotice = { id: number; text: string };

export function useQrNotice(): [QrNotice | undefined, (text: string) => void] {
  const [notice, setNotice] = useState<QrNotice>();
  return [
    notice,
    (text) => {
      setNotice({ id: Date.now(), text });
    },
  ];
}
