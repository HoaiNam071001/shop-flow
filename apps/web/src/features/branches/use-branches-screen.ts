import { type BranchDetail, type BranchStatusFilter } from '@shopflow/contracts';
import { useState } from 'react';

type Editing = { branch?: BranchDetail };
type Notice = { id: number; text: string };

export type BranchesScreenState = {
  status: BranchStatusFilter;
  setStatus: (status: BranchStatusFilter) => void;
  q: string;
  setQ: (q: string) => void;
  /** The open detail modal: `{}` for a new branch. */
  editing?: Editing;
  setEditing: (editing?: Editing) => void;
  stopping?: BranchDetail;
  setStopping: (branch?: BranchDetail) => void;
  notice?: Notice;
  /** Closes every dialog and shows a success toast. */
  notify: (text: string) => void;
};

/** Filters, open dialogs and the last toast of A50. */
export function useBranchesScreen(): BranchesScreenState {
  const [status, setStatus] = useState<BranchStatusFilter>('active');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Editing>();
  const [stopping, setStopping] = useState<BranchDetail>();
  const [notice, setNotice] = useState<Notice>();
  const notify = (text: string): void => {
    setEditing(undefined);
    setStopping(undefined);
    setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
  };
  return { status, setStatus, q, setQ, editing, setEditing, stopping, setStopping, notice, notify };
}
