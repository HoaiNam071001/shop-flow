import { useCallback, useState } from 'react';

import { isRemembered, readChoice, saveChoice, type WorkspaceChoice } from './workspace-storage';

export type Workspace = {
  choice: WorkspaceChoice | null;
  /** Whether the choice is remembered on this device, to keep that setting on the next save. */
  remembered: boolean;
  choose: (choice: Omit<WorkspaceChoice, 'userId'>, remember: boolean) => void;
  /** Keeps the workspace and moves to another branch (the admin branch switcher). */
  switchBranch: (branchId: string) => void;
};

/** The branch and workspace the user works in, kept across reloads. Callbacks keep their identity. */
export function useWorkspace(userId: string): Workspace {
  const [choice, setChoice] = useState(() => readChoice(userId));
  const [remembered, setRemembered] = useState(() => isRemembered(userId));

  const choose = useCallback(
    (next: Omit<WorkspaceChoice, 'userId'>, remember: boolean) => {
      const full = { ...next, userId };
      saveChoice(full, remember);
      setChoice(full);
      setRemembered(remember);
    },
    [userId],
  );
  const switchBranch = useCallback(
    (branchId: string) => {
      if (choice !== null) {
        choose({ space: choice.space, branchId }, remembered);
      }
    },
    [choice, remembered, choose],
  );
  return { choice, remembered, choose, switchBranch };
}
