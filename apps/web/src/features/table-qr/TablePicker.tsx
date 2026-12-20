import { TABLE_QR_PRINT_MAX, type TableQr } from '@shopflow/contracts';
import {
  Alert,
  Badge,
  Button,
  Dropdown,
  SearchField,
  Switch,
  Table,
  type TableColumn,
} from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t, tf } from '@/i18n';

import styles from './table-qr.module.css';
import { ALL_ZONES, NO_ZONE, type QrSelection } from './use-qr-selection';

const TOKEN_TAIL = 4;

type Props = {
  tables: readonly TableQr[];
  selection: QrSelection;
  busyId: string | undefined;
  onIssue: (table: TableQr) => void;
};

function zoneOptions(tables: readonly TableQr[]): { value: string; label: string }[] {
  const names = [...new Set(tables.flatMap((table) => (table.zone ? [table.zone] : [])))];
  const options = names
    .sort((a, b) => a.localeCompare(b, 'vi'))
    .map((zone) => ({ value: zone, label: zone }));
  const loose = tables.some((table) => table.zone === null);
  return [
    { value: ALL_ZONES, label: t('qr.allZones') },
    ...options,
    ...(loose ? [{ value: NO_ZONE, label: t('qr.noZone') }] : []),
  ];
}

function limitMessage({ over, missing }: QrSelection): string {
  if (over > 0) {
    return tf('qr.limitOver', { max: TABLE_QR_PRINT_MAX, extra: over });
  }
  return missing > 0 ? tf('qr.limitMissing', { count: missing }) : '';
}

function columns({ selection, busyId, onIssue }: Props): TableColumn<TableQr>[] {
  return [
    {
      key: 'pick',
      label: t('qr.col.pick'),
      render: (table) => (
        <input
          type="checkbox"
          aria-label={tf('qr.pickTable', { code: table.code })}
          checked={selection.has(table.id)}
          onChange={(event) => {
            selection.toggle(table.id, event.currentTarget.checked);
          }}
        />
      ),
    },
    { key: 'code', label: t('qr.col.table'), render: (table) => <b>{table.code}</b> },
    { key: 'zone', label: t('qr.col.zone'), render: (table) => table.zone ?? t('qr.noZone') },
    {
      key: 'qr',
      label: t('qr.col.qr'),
      render: (table) => (
        <Badge tone={table.token ? 'success' : 'warning'}>
          {table.token ? `${t('qr.has')} …${table.token.slice(-TOKEN_TAIL)}` : t('qr.none')}
        </Badge>
      ),
    },
    {
      key: 'action',
      label: t('qr.col.action'),
      render: (table) => (
        <Button
          size="sm"
          variant="secondary"
          disabled={busyId === table.id}
          onClick={() => {
            onIssue(table);
          }}
        >
          {table.token ? t('qr.reissue') : t('qr.issue')}
        </Button>
      ),
    },
  ];
}

/** Zone and code filters, the table list with its QR state, and the print limits. */
export function TablePicker(props: Props): ReactNode {
  const { tables, selection } = props;
  const limit = limitMessage(selection);
  return (
    <section className={styles.panel} aria-labelledby="qr-pick-title">
      <div className={styles.head}>
        <h2 id="qr-pick-title">{t('qr.pick')}</h2>
        <span className={styles.hint} role="status">
          {tf('qr.picked', { count: selection.chosen.length, total: tables.length })}
        </span>
      </div>
      <div className={styles.fields}>
        <Dropdown
          label={t('qr.zone')}
          value={selection.zone}
          options={zoneOptions(tables)}
          manage={{ href: ROUTES.floorEditor, label: t('qr.manageZones') }}
          onChange={selection.setZone}
        />
        <SearchField placeholder={t('qr.searchCode')} onSearch={selection.setSearch} />
      </div>
      <Switch
        label={t('qr.pickAll')}
        checked={selection.allVisibleChosen}
        onChange={selection.toggleVisible}
      />
      {limit ? <Alert tone="danger">{limit}</Alert> : null}
      <Table
        label={t('qr.tableList')}
        columns={columns(props)}
        rows={selection.visible}
        emptyState={{ icon: 'grid', title: t('qr.noMatch') }}
        sort={null}
      />
      <p className={styles.hint}>{t('qr.urlHint')}</p>
    </section>
  );
}
