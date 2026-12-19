import { type Staff } from '@shopflow/contracts';

import { tf } from '@/i18n';

import { useStaffWrite } from './staff-api';

/** Unlocking needs no confirmation: it only restores access. */
export function useUnlock(
  token: string,
  onUnlocked: (message: string) => void,
): (staff: Staff) => void {
  const write = useStaffWrite(token);
  return (staff) => {
    write.mutate(
      { kind: 'unlock', id: staff.id },
      {
        onSuccess: () => {
          onUnlocked(tf('staff.unlockedDone', { name: staff.name }));
        },
      },
    );
  };
}
