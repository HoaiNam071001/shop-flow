import { type Branch, type Role } from '@shopflow/contracts';
import { type ReactNode } from 'react';

import { LockDialog } from './LockDialog';
import { ResetPasswordDialog } from './ResetPasswordDialog';
import { StaffDialog } from './StaffDialog';
import { type StaffScreenState } from './use-staff-screen';
import { useUnlock } from './use-unlock';

type StaffDialogsProps = {
  token: string;
  userId: string;
  roles: readonly Role[];
  branches: readonly Branch[];
  state: StaffScreenState;
};

/** Whichever of the edit, lock and reset-password dialogs is open. */
export function StaffDialogs({
  token,
  userId,
  roles,
  branches,
  state,
}: StaffDialogsProps): ReactNode {
  const { dialog, setDialog, notify } = state;
  const unlock = useUnlock(token, notify);
  if (!dialog) {
    return null;
  }
  const close = (): void => {
    setDialog(undefined);
  };
  if (dialog.kind === 'lock') {
    return <LockDialog token={token} staff={dialog.staff} onClose={close} onLocked={notify} />;
  }
  if (dialog.kind === 'reset') {
    return (
      <ResetPasswordDialog token={token} staff={dialog.staff} onClose={close} onDone={notify} />
    );
  }
  return (
    <StaffDialog
      token={token}
      userId={userId}
      roles={roles}
      branches={branches}
      staff={dialog.staff}
      onClose={close}
      onSaved={notify}
      onLock={(staff) => {
        setDialog({ kind: 'lock', staff });
      }}
      onUnlock={unlock}
      onReset={(staff) => {
        setDialog({ kind: 'reset', staff });
      }}
    />
  );
}
