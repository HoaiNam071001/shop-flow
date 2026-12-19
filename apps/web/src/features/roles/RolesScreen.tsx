import { Alert, Button, Icon, SearchField, Skeleton, Toast, ToastRegion } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';
import { useRoles } from '@/lib/roles';

import { DeleteRoleDialog } from './DeleteRoleDialog';
import { RoleDialog } from './RoleDialog';
import { normalize, RoleMatrix } from './RoleMatrix';
import { SaveBar } from './SaveBar';
import styles from './roles.module.css';
import { useRolesScreen, type RolesScreenState } from './use-roles-screen';

export type RolesScreenProps = {
  token: string;
  userId: string;
  /** Places the toolbar actions and the page content inside the admin frame. */
  frame: (actions: ReactNode, content: ReactNode) => ReactNode;
};

function Legend(): ReactNode {
  return (
    <span className={styles.legend}>
      <span aria-hidden="true">✓</span> {t('roles.legendOwn')}
      <span aria-hidden="true">✓</span> {t('roles.legendInherited')}
    </span>
  );
}

function Dialogs({
  token,
  roles,
  state,
}: {
  token: string;
  roles: Parameters<typeof RoleDialog>[0]['roles'];
  state: RolesScreenState;
}): ReactNode {
  return (
    <>
      {state.editing ? (
        <RoleDialog
          token={token}
          roles={roles}
          role={state.editing.role}
          onClose={() => {
            state.setEditing(undefined);
          }}
          onSaved={state.notify}
          onDelete={(role) => {
            state.setEditing(undefined);
            state.setDeleting(role);
          }}
        />
      ) : null}
      {state.deleting ? (
        <DeleteRoleDialog
          token={token}
          role={state.deleting}
          onClose={() => {
            state.setDeleting(undefined);
          }}
          onDeleted={state.notify}
        />
      ) : null}
    </>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }): ReactNode {
  return (
    <Alert
      tone="danger"
      action={
        <Button size="sm" variant="secondary" onClick={onRetry}>
          {t('error.retry')}
        </Button>
      }
    >
      {t('roles.loadError')}
    </Alert>
  );
}

type BodyProps = {
  token: string;
  list: ReturnType<typeof useRoles>;
  state: RolesScreenState;
};

function Body({ token, list, state }: BodyProps): ReactNode {
  const roles = list.data ?? [];
  const dirtyNames = roles.filter((role) => state.draft.has(role.id)).map((role) => role.name);
  return (
    <div className={styles.page}>
      <div className={styles.filters}>
        <div className={styles.search}>
          <SearchField
            placeholder={t('roles.search')}
            onSearch={(q) => {
              state.setQ(normalize(q));
            }}
          />
        </div>
        <span className={styles.spacer} />
        <Legend />
      </div>
      {list.isPending ? <Skeleton /> : null}
      {list.isError ? <LoadError onRetry={() => void list.refetch()} /> : null}
      {list.isSuccess ? (
        <RoleMatrix
          roles={roles}
          draft={state.draft}
          query={state.q}
          onToggle={state.toggle}
          onEdit={(role) => {
            state.setEditing({ role });
          }}
        />
      ) : null}
      {dirtyNames.length > 0 ? (
        <SaveBar
          names={dirtyNames}
          saving={state.saving}
          failed={state.saveFailed}
          onDiscard={state.discard}
          onSave={() => {
            state.save(roles);
          }}
        />
      ) : null}
      <Dialogs token={token} roles={roles} state={state} />
      <Notice state={state} />
    </div>
  );
}

function Notice({ state }: { state: RolesScreenState }): ReactNode {
  return (
    <ToastRegion label={t('roles.notices')}>
      {state.notice ? (
        <Toast
          key={state.notice.id}
          tone="success"
          title={state.notice.text}
          closeLabel={t('close')}
        />
      ) : null}
    </ToastRegion>
  );
}

/** A41 Role và permission: a matrix of roles and permissions, edited then saved together. */
export function RolesScreen({ token, userId, frame }: RolesScreenProps): ReactNode {
  const state = useRolesScreen(token);
  const list = useRoles({ token, userId });
  const actions = (
    <Button
      size="sm"
      icon={<Icon name="plus" />}
      disabled={!list.isSuccess}
      onClick={() => {
        state.setEditing({});
      }}
    >
      {t('roles.add')}
    </Button>
  );
  return frame(actions, <Body token={token} list={list} state={state} />);
}
