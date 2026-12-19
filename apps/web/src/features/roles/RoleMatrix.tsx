import { PERMISSIONS, type PermissionKey, type Role } from '@shopflow/contracts';
import { Badge } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { MatrixCell } from './MatrixCell';
import { PERMISSION_GROUPS } from './permission-groups';
import { currentPermissions, type Draft } from './role-model';
import styles from './roles.module.css';

const OWNER_ROLE_KEY = 'owner';
const OWNER_REQUIRED = [PERMISSIONS.USER_MANAGE, PERMISSIONS.ROLE_MANAGE];

type RoleMatrixProps = {
  roles: readonly Role[];
  draft: Draft;
  /** Already normalized search text; empty shows every permission. */
  query: string;
  onToggle: (role: Role, permission: PermissionKey, checked: boolean) => void;
  onEdit: (role: Role) => void;
};

/** Lower case without diacritics, so "xem ban" finds "Xem sơ đồ bàn". */
export const normalize = (text: string): string =>
  text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');

function RoleHead({ role, onEdit }: { role: Role; onEdit: (role: Role) => void }): ReactNode {
  return (
    <th scope="col" className={styles.role}>
      <div>{role.name}</div>
      <div className={styles.meta}>
        {tf('roles.users', { count: role.userCount })}
        {role.isSystem ? (
          <Badge>{t('roles.default')}</Badge>
        ) : (
          <button
            type="button"
            className={styles.link}
            aria-label={tf('roles.editTitle', { name: role.name })}
            onClick={() => {
              onEdit(role);
            }}
          >
            {t('roles.edit')}
          </button>
        )}
      </div>
    </th>
  );
}

/** The owner always keeps the permissions that manage staff and roles. */
const isLocked = (role: Role, permission: PermissionKey): boolean =>
  role.key === OWNER_ROLE_KEY && OWNER_REQUIRED.some((required) => required === permission);

/** Permissions as rows in groups, roles as columns. */
export function RoleMatrix({ roles, draft, query, onToggle, onEdit }: RoleMatrixProps): ReactNode {
  const groups = PERMISSION_GROUPS.map((group) => ({
    ...group,
    permissions: group.permissions.filter((row) =>
      normalize(`${row.key} ${t(row.label)}`).includes(query),
    ),
  })).filter((group) => group.permissions.length > 0);
  if (groups.length === 0) {
    return (
      <div className={styles.wrap}>
        <p role="status">{t('roles.empty')}</p>
      </div>
    );
  }
  return (
    <div className={styles.wrap}>
      <table className={styles.matrix} aria-label={t('roles.matrix')}>
        <thead>
          <tr>
            <th scope="col" className={styles.perm}>
              {t('roles.col.permission')}
            </th>
            {roles.map((role) => (
              <RoleHead key={role.id} role={role} onEdit={onEdit} />
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => (
            <GroupRows key={group.label} group={group} {...{ roles, draft, onToggle }} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

type GroupRowsProps = Pick<RoleMatrixProps, 'roles' | 'draft' | 'onToggle'> & {
  group: (typeof PERMISSION_GROUPS)[number];
};

function GroupRows({ group, roles, draft, onToggle }: GroupRowsProps): ReactNode {
  return (
    <>
      <tr className={styles.groupRow}>
        <th colSpan={roles.length + 1}>{t(group.label)}</th>
      </tr>
      {group.permissions.map((row) => (
        <tr key={row.key}>
          <th scope="row" className={styles.perm}>
            {t(row.label)}
            <span className={styles.key}>{row.key}</span>
          </th>
          {roles.map((role) => (
            <MatrixCell
              key={role.id}
              role={role}
              permission={row.key}
              locked={isLocked(role, row.key)}
              label={t(row.label)}
              checked={currentPermissions(role, draft).includes(row.key)}
              changed={
                currentPermissions(role, draft).includes(row.key) !==
                role.permissions.includes(row.key)
              }
              onToggle={(checked) => {
                onToggle(role, row.key, checked);
              }}
            />
          ))}
        </tr>
      ))}
    </>
  );
}
