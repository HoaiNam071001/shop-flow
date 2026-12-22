import type { KitchenSetup, Printer } from '@shopflow/contracts';
import { Button, EmptyState, Table, type TableColumn } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import styles from './stations.module.css';
import type { StationsScreenState } from './use-stations-screen';

type Props = { state: StationsScreenState; setup: KitchenSetup; manage: boolean };

function Connection({ printer }: { printer: Printer }): ReactNode {
  return (
    <span className={styles.stack}>
      {t(`printers.connection.${printer.connection}`)}
      {printer.host === null ? null : (
        <small className={styles.hint}>{`${printer.host}:${String(printer.port ?? '')}`}</small>
      )}
    </span>
  );
}

function Actions({
  printer,
  state,
  manage,
}: { printer: Printer } & Omit<Props, 'setup'>): ReactNode {
  return (
    <span className={styles.actions}>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          state.setPrinterDialog({ printer });
        }}
      >
        {t(manage ? 'printers.edit' : 'printers.view')}
      </Button>
      <Button size="sm" variant="secondary" disabled title={t('printers.testUnavailable')}>
        {t('printers.test')}
      </Button>
      {manage ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={state.busy}
          onClick={() => {
            state.removePrinter(printer);
          }}
        >
          {t('printers.delete')}
        </Button>
      ) : null}
    </span>
  );
}

function columns({ state, setup, manage }: Props): TableColumn<Printer>[] {
  const usedBy = (id: string): string[] =>
    setup.stations.filter((station) => station.printerId === id).map(({ name }) => name);
  return [
    { key: 'name', label: t('printers.col.printer'), render: ({ name }) => <b>{name}</b> },
    {
      key: 'connection',
      label: t('printers.col.connection'),
      render: (printer) => <Connection printer={printer} />,
    },
    {
      key: 'paper',
      label: t('printers.col.paper'),
      render: ({ paperWidth }) => tf('printers.paperValue', { width: paperWidth }),
    },
    {
      key: 'usedBy',
      label: t('printers.col.usedBy'),
      render: ({ id }) =>
        usedBy(id).join(', ') || <span className={styles.hint}>{t('printers.unused')}</span>,
    },
    {
      key: 'actions',
      label: t('printers.col.actions'),
      render: (printer) => <Actions printer={printer} state={state} manage={manage} />,
    },
  ];
}

export function PrintersPane(props: Props): ReactNode {
  return (
    <div className={styles.pane}>
      <p className={styles.note}>{t('printers.note')}</p>
      {props.setup.printers.length > 0 ? (
        <Table
          columns={columns(props)}
          rows={props.setup.printers}
          label={t('printers.list')}
          emptyState={{ title: t('printers.empty') }}
        />
      ) : (
        <EmptyState icon="print" title={t('printers.empty')} />
      )}
    </div>
  );
}
