import type { ReactNode } from 'react';

import { CheckboxGroup } from '@/components/CheckboxGroup';
import { t, tf, type MessageKey } from '@/i18n';

import { PriceLineRow } from './PriceLineRow';
import { PriceTable } from './PriceTable';
import type { LinesState } from './use-price-lines';

type Props = { state: LinesState; readOnly: boolean; disabled: boolean; failedLine?: string };
type Choice = (option: { label: string; value: string }) => ReactNode;
const columns = [
  { label: 'prices.productVariant' },
  { label: 'prices.base', number: true },
  { label: 'prices.linePrice', number: true },
  { label: 'prices.delta', number: true },
] satisfies { label: MessageKey; number?: boolean }[];

function selectAll({ lines, selected, select }: LinesState, disabled: boolean): ReactNode {
  const all = lines.length === selected.length;
  return (
    <input
      type="checkbox"
      aria-label={t('prices.selectAll')}
      checked={all}
      disabled={disabled}
      ref={(node) => {
        if (node) {
          Object.assign(node, { indeterminate: !all && selected.length > 0 });
        }
      }}
      onChange={(event) => {
        select(event.currentTarget.checked ? lines.map(({ variantId }) => variantId) : []);
      }}
    />
  );
}

function renderLines({ state, readOnly, disabled, failedLine }: Props, choice?: Choice): ReactNode {
  return (
    <PriceTable
      label="prices.linesRegion"
      leading={!readOnly && selectAll(state, disabled)}
      columns={readOnly ? columns : [...columns, { label: 'prices.actions' }]}
    >
      {state.lines.map((line) => (
        <PriceLineRow
          key={line.variantId}
          line={line}
          state={state}
          disabled={disabled}
          readOnly={readOnly}
          saveError={failedLine === line.variantId}
          selection={choice?.({
            label: tf('prices.selectSku', { sku: line.sku }),
            value: line.variantId,
          })}
        />
      ))}
    </PriceTable>
  );
}

export function PriceLineTable(props: Props): ReactNode {
  const { state, readOnly, disabled } = props;
  if (readOnly) {
    return renderLines(props);
  }
  return (
    <CheckboxGroup
      label={t('prices.linesRegion')}
      hideLabel
      options={[]}
      value={state.selected}
      onChange={state.select}
      disabled={disabled}
      render={(choice) => renderLines(props, choice)}
    />
  );
}
