import { useState } from 'react';

import { isRemembered, readChoice, saveChoice, type WorkspaceChoice } from './workspace-storage';

export type Workspace = {
  choice: WorkspaceChoice | null;
  choose: (choice: Omit<WorkspaceChoice, 'userId'>, remember: boolean) => void;
  /** Keeps the workspace and moves to another branch (the admin branch switcher). */
  switchBranch: (branchId: string) => void;
};

/** The branch and workspace the user works in, kept across reloads. */
export function useWorkspace(userId: string): Workspace {
  const [choice, setChoice] = useState(() => readChoice(userId));
  function choose(next: Omit<WorkspaceChoice, 'userId'>, remember: boolean): void {
    const full = { ...next, userId };
    saveChoice(full, remember);
    setChoice(full);
  }
  function switchBranch(branchId: string): void {
    if (choice !== null) {
      choose({ space: choice.space, branchId }, isRemembered(userId));
    }
  }
  return { choice, choose, switchBranch };
}
