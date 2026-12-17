import type { ReactNode } from 'react';

import { Dialog, type DialogProps } from '@/components/Dialog/Dialog';

export type SheetProps = DialogProps;

export function Sheet(props: SheetProps): ReactNode {
  return <Dialog {...props} sheet />;
}
