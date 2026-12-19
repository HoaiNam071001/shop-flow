import { type Staff, type StaffStatusFilter } from '@shopflow/contracts';
import { useState } from 'react';

export type Dialog = { kind: 'edit'; staff?: Staff } | { kind: 'lock' | 'reset'; staff: Staff };

type Notice = { id: number; text: string };

export type StaffScreenState = {
  status: StaffStatusFilter;
  setStatus: (status: StaffStatusFilter) => void;
  branchId: string;
  setBranchId: (branchId: string) => void;
  q: string;
  setQ: (q: string) => void;
  /** The open dialog: `{ kind: 'edit' }` without staff adds an account. */
  dialog?: Dialog;
  setDialog: (dialog?: Dialog) => void;
  notice?: Notice;
  /** Closes the dialog and shows a success toast. */
  notify: (text: string) => void;
};

/** Filters, the open dialog and the last toast of A40. */
export function useStaffScreen(): StaffScreenState {
  const [status, setStatus] = useState<StaffStatusFilter>('active');
  const [branchId, setBranchId] = useState('');
  const [q, setQ] = useState('');
  const [dialog, setDialog] = useState<Dialog>();
  const [notice, setNotice] = useState<Notice>();
  const notify = (text: string): void => {
    setDialog(undefined);
    setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
  };
  return { status, setStatus, branchId, setBranchId, q, setQ, dialog, setDialog, notice, notify };
}
