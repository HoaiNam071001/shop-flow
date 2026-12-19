import { type PermissionKey, type Role } from '@shopflow/contracts';
import { Checkbox } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { tf } from '@/i18n';
import { cx } from '@/lib/cx';

import styles from './roles.module.css';

type MatrixCellProps = {
  role: Role;
  permission: PermissionKey;
  /** What the permission is called, for the checkbox name. */
  label: string;
  /** Whether the role currently has it, with unsaved edits applied. */
  checked: boolean;
  /** Differs from what is saved, so the cell is highlighted until saved or discarded. */
  changed: boolean;
  /** The permission cannot be taken away from this role. */
  locked: boolean;
  onToggle: (checked: boolean) => void;
};

/** One checkbox: does this role have this permission. */
export function MatrixCell({
  role,
  permission,
  label,
  checked,
  changed,
  locked,
  onToggle,
}: MatrixCellProps): ReactNode {
  return (
    <td data-permission={permission} className={cx(changed && styles.changed)}>
      <Checkbox
        aria-label={tf('roles.cell', { role: role.name, permission: label })}
        checked={checked}
        disabled={locked}
        onChange={(event) => {
          onToggle(event.target.checked);
        }}
      />
    </td>
  );
}
