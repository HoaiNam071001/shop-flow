import type { ReactNode } from 'react';

import { Dialog, type DialogProps } from '@/components/Dialog';

export type ModalProps = DialogProps;

export function Modal(props: ModalProps): ReactNode {
  return <Dialog {...props} />;
}
