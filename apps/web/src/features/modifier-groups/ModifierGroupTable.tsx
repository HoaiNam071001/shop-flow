import type { ModifierGroup } from '@shopflow/contracts';
import { Badge, Table, type TableColumn } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { ModifierGroupBadges } from './ModifierGroupBadges';
import { OrderButtons } from './OrderButtons';
import { MULTI, groupMode } from './modifier-group-form';
import styles from './modifier-groups.module.css';
import type { useModifierGroupsScreen } from './use-modifier-groups-screen';

type Props = { state: ReturnType<typeof useModifierGroupsScreen>; manage: boolean };

function rule({ minSelect, maxSelect }: ModifierGroup, multi: boolean): string {
  if (multi) {
    return tf('modifierGroups.multiRule', { min: minSelect, max: maxSelect });
  }
  return t(minSelect > 0 ? 'modifierGroups.singleRequired' : 'modifierGroups.singleOptional');
}

function orderColumn({ order, groups }: Props['state']): TableColumn<ModifierGroup> {
  return {
    key: 'order',
    label: t('modifierGroups.order'),
    render: (group) => {
      const index = groups.indexOf(group);
      return (
        <OrderButtons
          name={group.name}
          index={index}
          length={groups.length}
          busy={order.busy}
          move={(offset, button) => {
            order.move(index, offset, button);
          }}
        />
      );
    },
  };
}

function columns({ state, manage }: Props): TableColumn<ModifierGroup>[] {
  const { order, setEditing } = state;
  const main: TableColumn<ModifierGroup>[] = [
    {
      key: 'name',
      label: t('modifierGroups.group'),
      render: (group) => (
        <div className={styles.badges}>
          <button
            className={styles.name}
            type="button"
            disabled={order.busy}
            onClick={() => {
              setEditing({ group });
            }}
          >
            {group.name}
          </button>
          {group.isActive ? null : <Badge>{t('modifierGroups.stop')}</Badge>}
        </div>
      ),
    },
    {
      key: 'mode',
      label: t('modifierGroups.mode'),
      render: (group) => {
        const multi = groupMode(group) === MULTI;
        return <Badge tone={multi ? 'info' : 'neutral'}>{rule(group, multi)}</Badge>;
      },
    },
    {
      key: 'values',
      label: t('modifierGroups.values'),
      render: (group) => <ModifierGroupBadges group={group} />,
    },
  ];
  if (manage) {
    main.push(orderColumn(state));
  }
  return main;
}

export function ModifierGroupTable(props: Props): ReactNode {
  return (
    <Table
      columns={columns(props)}
      rows={props.state.filter.rows}
      label={t('nav.modifierGroups')}
      emptyState={{ title: t('modifierGroups.noResults') }}
      getRowProps={(row) => ({ className: row.isActive ? undefined : styles.inactive })}
    />
  );
}
