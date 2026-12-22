import { useState } from 'react';

export type Notice = { id: number; text: string; tone: 'success' | 'danger' };
export type Say = (text: string, tone?: Notice['tone']) => void;

/** The latest toast of the screen; a new id restarts the toast even with the same text. */
export function useNotice(): { notice?: Notice; say: Say } {
  const [notice, setNotice] = useState<Notice>();
  const say: Say = (text, tone = 'success') => {
    setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, text, tone }));
  };
  return { notice, say };
}
