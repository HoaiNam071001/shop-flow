import { Button, Icon, Toast, ToastRegion } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import type { ModifierGroupsCaller } from '@/lib/modifier-groups-query';

import { ModifierGroupDialog } from './ModifierGroupDialog';
import { ModifierGroupList } from './ModifierGroupList';
import styles from './modifier-groups.module.css';
import { useModifierGroupsScreen } from './use-modifier-groups-screen';

type Props = ModifierGroupsCaller & {
  manage: boolean;
  frame: (actions: ReactNode, content: ReactNode) => ReactNode;
};

export function ModifierGroupsScreen({ frame, manage, ...caller }: Props): ReactNode {
  const state = useModifierGroupsScreen(caller);
  const { list, order, editing, setEditing, notice } = state;
  return frame(
    manage ? (
      <Button
        size="sm"
        icon={<Icon name="plus" />}
        disabled={list.isPending || list.isError || order.busy}
        onClick={() => {
          setEditing({});
        }}
      >
        {t('modifierGroups.add')}
      </Button>
    ) : null,
    <div className={styles.page}>
      <ModifierGroupList manage={manage} state={state} />
      {editing ? (
        <ModifierGroupDialog
          caller={caller}
          group={editing.group}
          appendSort={state.appendSort}
          manage={manage}
          onClose={() => {
            setEditing(undefined);
          }}
          onSaved={state.saved}
        />
      ) : null}
      <ToastRegion label={t('modifierGroups.notices')}>
        {notice ? (
          <Toast key={notice.id} title={t(notice.message)} tone="success" closeLabel={t('close')} />
        ) : null}
      </ToastRegion>
    </div>,
  );
}
