import { type PermissionKey, type Role } from '@shopflow/contracts';
import { useState } from 'react';

import { t, tf } from '@/i18n';

import { toggled, type Draft } from './role-model';
import { useRoleWrite } from './roles-api';

type Notice = { id: number; text: string };

export type RolesScreenState = {
  q: string;
  setQ: (q: string) => void;
  draft: Draft;
  toggle: (role: Role, permission: PermissionKey, checked: boolean) => void;
  discard: () => void;
  save: (roles: readonly Role[]) => void;
  saving: boolean;
  saveFailed: boolean;
  /** The open role dialog: `{}` for a new role. */
  editing?: { role?: Role };
  setEditing: (editing?: { role?: Role }) => void;
  deleting?: Role;
  setDeleting: (role?: Role) => void;
  notice?: Notice;
  /** Closes every dialog and shows a success toast. */
  notify: (text: string) => void;
};

type SaveOptions = { token: string; draft: Draft; onSaved: (message: string) => void };

/** Saves every edited role, then reports which ones. */
function useSaveDrafts({ token, draft, onSaved }: SaveOptions) {
  const write = useRoleWrite(token);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const save = (roles: readonly Role[]): void => {
    if (saving) {
      return;
    }
    setSaving(true);
    setSaveFailed(false);
    const changed = roles.filter((role) => draft.has(role.id));
    void Promise.all(
      changed.map((role) =>
        write.mutateAsync({
          kind: 'update',
          id: role.id,
          input: { permissions: [...(draft.get(role.id) ?? [])] },
        }),
      ),
    )
      .then(() => {
        onSaved(
          tf('roles.savedPermissions', { names: changed.map((r) => `“${r.name}”`).join(', ') }),
        );
      })
      .catch(() => {
        setSaveFailed(true);
      })
      .finally(() => {
        setSaving(false);
      });
  };
  return { save, saving, saveFailed };
}

/** Search, unsaved permission edits, open dialogs and the last toast of A41. */
export function useRolesScreen(token: string): RolesScreenState {
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState<Draft>(new Map());
  const [editing, setEditing] = useState<{ role?: Role }>();
  const [deleting, setDeleting] = useState<Role>();
  const [notice, setNotice] = useState<Notice>();
  const notify = (text: string): void => {
    setEditing(undefined);
    setDeleting(undefined);
    setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
  };
  const saving = useSaveDrafts({
    token,
    draft,
    onSaved: (text) => {
      setDraft(new Map());
      notify(text);
    },
  });
  return {
    q,
    setQ,
    draft,
    toggle: (role, permission, checked) => {
      setDraft((current) => toggled(current, role, permission, checked));
    },
    discard: () => {
      setDraft(new Map());
    },
    ...saving,
    editing,
    setEditing,
    deleting,
    setDeleting,
    notice,
    notify,
  };
}

export const unsavedText = (names: readonly string[]): string =>
  tf('roles.unsaved', { names: names.map((name) => `“${name}”`).join(', ') });

export const saveErrorText = (): string => t('roles.saveError');
