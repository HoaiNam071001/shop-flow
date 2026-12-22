import {
  ALWAYS_ON_METHODS,
  isMethodIn,
  UNAVAILABLE_METHODS,
  type PaymentMethod,
  type PaymentSetup,
} from '@shopflow/contracts';
import { IconButton, Switch, Table, type TableColumn } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { MethodConfig } from './MethodConfig';
import { methodName, methodNote } from './payment-text';
import styles from './payments.module.css';
import type { PaymentsScreenState } from './use-payments-screen';

type Props = { state: PaymentsScreenState; setup: PaymentSetup; methods: PaymentMethod[] };

const DIRECTIONS = [
  { offset: -1, icon: 'arrow-up', label: 'payments.moveUp' },
  { offset: 1, icon: 'arrow-down', label: 'payments.moveDown' },
] as const;

function Order({
  method,
  methods,
  state,
}: Omit<Props, 'setup'> & { method: PaymentMethod }): ReactNode {
  const index = methods.findIndex(({ kind }) => kind === method.kind);
  return (
    <span className={styles.actions}>
      {DIRECTIONS.map(({ offset, icon, label }) => {
        const target = index + offset;
        return (
          <IconButton
            key={offset}
            icon={icon}
            size="lg"
            label={tf(label, { name: methodName(method.kind) })}
            disabled={!state.manage || state.busy || target < 0 || target >= methods.length}
            onClick={() => {
              state.move(index, offset);
            }}
          />
        );
      })}
    </span>
  );
}

function columns({ state, setup, methods }: Props): TableColumn<PaymentMethod>[] {
  return [
    {
      key: 'name',
      label: t('payments.col.method'),
      render: ({ kind }) => (
        <span className={styles.name}>
          <b>{methodName(kind)}</b>
          <small className={styles.hint}>{methodNote(kind)}</small>
        </span>
      ),
    },
    {
      key: 'config',
      label: t('payments.col.config'),
      render: (method) => <MethodConfig method={method} setup={setup} state={state} />,
    },
    {
      key: 'enabled',
      label: t('payments.col.enabled'),
      render: (method) => (
        <Switch
          aria-label={tf('payments.enable', { name: methodName(method.kind) })}
          checked={method.enabled}
          disabled={
            !state.manage ||
            state.busy ||
            isMethodIn(ALWAYS_ON_METHODS, method.kind) ||
            isMethodIn(UNAVAILABLE_METHODS, method.kind)
          }
          onChange={(enabled) => {
            state.toggle(method, enabled);
          }}
        />
      ),
    },
    {
      key: 'order',
      label: t('payments.col.order'),
      render: (method) => <Order method={method} methods={methods} state={state} />,
    },
  ];
}

export function MethodTable(props: Props): ReactNode {
  return (
    <Table
      columns={columns(props)}
      rows={props.methods.map((method) => ({ ...method, id: method.kind }))}
      label={t('payments.methods')}
      emptyState={{ title: t('payments.noBranch') }}
    />
  );
}
