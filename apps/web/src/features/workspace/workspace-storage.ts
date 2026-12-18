import { z } from 'zod';

/** Storage key of the chosen branch and workspace. */
export const WORKSPACE_STORAGE_KEY = 'shopflow.workspace';

const choiceSchema = z.object({
  userId: z.string(),
  branchId: z.string().uuid(),
  space: z.enum(['pos', 'admin']),
});

export type WorkspaceChoice = z.infer<typeof choiceSchema>;

function parse(raw: string | null, userId: string): WorkspaceChoice | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed = choiceSchema.safeParse(JSON.parse(raw));
    // A choice saved by another user on this device is not theirs to reuse.
    return parsed.success && parsed.data.userId === userId ? parsed.data : null;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }
}

/**
 * The saved choice for this user. "Remember on this device" keeps it in localStorage; otherwise it
 * lasts for this tab only (sessionStorage), so a reload does not ask again.
 */
export function readChoice(userId: string): WorkspaceChoice | null {
  return (
    parse(sessionStorage.getItem(WORKSPACE_STORAGE_KEY), userId) ??
    parse(localStorage.getItem(WORKSPACE_STORAGE_KEY), userId)
  );
}

export function saveChoice(choice: WorkspaceChoice, remember: boolean): void {
  const raw = JSON.stringify(choice);
  sessionStorage.setItem(WORKSPACE_STORAGE_KEY, raw);
  if (remember) {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, raw);
  } else {
    localStorage.removeItem(WORKSPACE_STORAGE_KEY);
  }
}

/** Remembered on this device (localStorage), as opposed to this tab only. */
export function isRemembered(userId: string): boolean {
  return parse(localStorage.getItem(WORKSPACE_STORAGE_KEY), userId) !== null;
}
