import { z } from 'zod';

/** Storage key of the chosen branch and workspace. */
export const WORKSPACE_STORAGE_KEY = 'shopflow.workspace';

const choiceSchema = z.object({
  userId: z.string(),
  branchId: z.string().uuid(),
  // Checked against the workspaces the user may open when it is read back (app/screens.ts).
  space: z.string().min(1),
});

export type WorkspaceChoice = z.infer<typeof choiceSchema>;

/**
 * Storage can be blocked (private mode, site settings) and then throws a SecurityError. The
 * choice is a convenience, so a blocked store means "nothing saved", never a crash.
 */
function read(store: () => Storage): string | null {
  try {
    return store().getItem(WORKSPACE_STORAGE_KEY);
  } catch (error) {
    if (error instanceof DOMException) {
      return null;
    }
    throw error;
  }
}

function write(store: () => Storage, raw: string | null): void {
  try {
    if (raw === null) {
      store().removeItem(WORKSPACE_STORAGE_KEY);
    } else {
      store().setItem(WORKSPACE_STORAGE_KEY, raw);
    }
  } catch (error) {
    if (!(error instanceof DOMException)) {
      throw error;
    }
  }
}

const session = (): Storage => sessionStorage;
const local = (): Storage => localStorage;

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
  return parse(read(session), userId) ?? parse(read(local), userId);
}

export function saveChoice(choice: WorkspaceChoice, remember: boolean): void {
  const raw = JSON.stringify(choice);
  write(session, raw);
  write(local, remember ? raw : null);
}

/** Remembered on this device (localStorage), as opposed to this tab only. */
export function isRemembered(userId: string): boolean {
  return parse(read(local), userId) !== null;
}
