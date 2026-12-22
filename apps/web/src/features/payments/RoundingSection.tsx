import {
  PAYMENT_ROUNDING_MODES,
  PAYMENT_ROUNDING_UNITS,
  roundingModeSchema,
  roundingUnitSchema,
  type PaymentRounding,
  type PaymentRoundingMode,
} from '@shopflow/contracts';
import { Badge, Card, Dropdown } from '@shopflow/ui';
import { formatMoney, roundToUnit, type RoundingMode } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import styles from './payments.module.css';
import type { PaymentsScreenState } from './use-payments-screen';

/** Two sample bills, one below and one above the half of every unit. */
const SAMPLE_LOW = 52_340;
const SAMPLE_HIGH = 52_680;
const MODES: Record<PaymentRoundingMode, RoundingMode> = {
  nearest: 'half-up',
  down: 'down',
  up: 'up',
};

function unitLabel(unit: number): string {
  return unit === 0 ? t('payments.rounding.none') : formatMoney(unit);
}

function example({ unit, mode }: PaymentRounding): string {
  if (unit === 0) {
    return t('payments.rounding.exact');
  }
  const round = (amount: number): string => formatMoney(roundToUnit(amount, unit, MODES[mode]));
  return tf('payments.rounding.example', {
    a: formatMoney(SAMPLE_LOW),
    ra: round(SAMPLE_LOW),
    b: formatMoney(SAMPLE_HIGH),
    rb: round(SAMPLE_HIGH),
  });
}

type Props = { state: PaymentsScreenState; rounding: PaymentRounding };

/** Organization-wide rounding of the amount to pay; each change saves at once. */
export function RoundingSection({ state, rounding }: Props): ReactNode {
  const disabled = !state.manage || state.busy;
  return (
    <Card
      title={t('payments.rounding.title')}
      actions={<Badge>{t('payments.rounding.scope')}</Badge>}
    >
      <div className={styles.section}>
        <div className={styles.pair}>
          <Dropdown
            label={t('payments.rounding.unit')}
            options={PAYMENT_ROUNDING_UNITS.map((unit) => ({
              value: String(unit),
              label: unitLabel(unit),
            }))}
            value={String(rounding.unit)}
            hint={example(rounding)}
            disabled={disabled}
            onChange={(value) => {
              state.setRounding({ ...rounding, unit: roundingUnitSchema.parse(Number(value)) });
            }}
          />
          <Dropdown
            label={t('payments.rounding.mode')}
            options={PAYMENT_ROUNDING_MODES.map((mode) => ({
              value: mode,
              label: t(`payments.rounding.${mode}`),
            }))}
            value={rounding.mode}
            disabled={disabled}
            onChange={(value) => {
              state.setRounding({ ...rounding, mode: roundingModeSchema.parse(value) });
            }}
          />
        </div>
        <p className={styles.hint}>{t('payments.rounding.note')}</p>
      </div>
    </Card>
  );
}
