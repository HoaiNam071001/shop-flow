import { type PermissionKey, type Role } from '@shopflow/contracts';
import { Checkbox } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { cx } from '@/lib/cx';

import { sourceOf, type Source } from './role-model';
import styles from './roles.module.css';

type MatrixCellProps = {
  role: Role;
  roles: readonly Role[];
  permission: PermissionKey;
  /** What the permission is called, for the checkbox name. */
  label: string;
  /** Whether a custom role currently has it, with unsaved edits applied. */
  checked: boolean;
  onToggle: (checked: boolean) => void;
};

function Tick({ source }: { source: Source }): ReactNode {
  if (source.kind === 'none') {
    return null;
  }
  const own = source.kind === 'own';
  const text = own ? t('roles.own') : tf('roles.inheritedFrom', { name: source.from });
  return (
    <span className={cx(styles.tick, own ? styles.own : styles.inherited)} title={text}>
      <span aria-hidden="true">✓</span>
      <span className="sf-visually-hidden">{text}</span>
    </span>
  );
}

/** Default roles show ticks (own or inherited); a custom role has a checkbox. */
export function MatrixCell({
  role,
  roles,
  permission,
  label,
  checked,
  onToggle,
}: MatrixCellProps): ReactNode {
  return (
    <td>
      {role.isSystem ? (
        <Tick source={sourceOf(role, permission, roles)} />
      ) : (
        <Checkbox
          aria-label={tf('roles.cell', { role: role.name, permission: label })}
          checked={checked}
          onChange={(event) => {
            onToggle(event.target.checked);
          }}
        />
      )}
    </td>
  );
}
