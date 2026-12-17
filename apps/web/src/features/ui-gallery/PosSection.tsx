import {
  MoneyDisplay,
  NumericKeypad,
  OrderLine,
  ProductTile,
  type KeypadInput,
} from '@shopflow/ui';
import { type ReactNode, useState } from 'react';

import { Block } from './Block';

const grid = {
  display: 'grid',
  gap: 'var(--space-3)',
  gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
};
/** Quick cash amounts in VND for the demo keypad. */
const SMALL_NOTE = 100_000;
const MEDIUM_NOTE = 200_000;
const LARGE_NOTE = 500_000;
const QUICK_AMOUNTS = [SMALL_NOTE, MEDIUM_NOTE, LARGE_NOTE];
const stepper = { incrementLabel: 'Thêm một', decrementLabel: 'Bớt một' };

function Tiles(): ReactNode {
  return (
    <div style={grid}>
      <ProductTile name="Cà phê sữa đá" note="Size M" category="orange" price={29000} />
      <ProductTile name="Trà đào cam sả" category="green" price={45000} />
      <ProductTile name="Bánh croissant" category="gold" price={32000} />
      <ProductTile name="Bạc xỉu" category="pink" price={32000} out outLabel="Tạm hết" />
    </div>
  );
}

function Lines(): ReactNode {
  const [qty, setQty] = useState(2);
  return (
    <div style={{ maxWidth: 360 }}>
      <OrderLine
        {...stepper}
        name="Cà phê sữa đá"
        options="Size L · Ít đá"
        price={35000}
        qty={2}
        sent
        sentLabel="Đã gửi bếp"
        category="orange"
      />
      <OrderLine
        {...stepper}
        name="Trà đào cam sả"
        options="Size M"
        price={45000}
        qty={qty}
        onQtyChange={setQty}
        category="green"
      />
    </div>
  );
}

function apply(current: string, input: KeypadInput): string {
  switch (input.type) {
    case 'digits':
      return (current + input.digits).replace(/^0+(?=\d)/, '');
    case 'backspace':
      return current.slice(0, -1);
    case 'amount':
      return String(input.amount);
    default: {
      const unreachable: never = input;
      return unreachable;
    }
  }
}

function Keypad(): ReactNode {
  const [typed, setTyped] = useState('');
  return (
    <div style={{ display: 'grid', gap: 'var(--space-3)', maxWidth: 320 }}>
      <MoneyDisplay live label="Khách đưa" value={Number(typed || '0')} />
      <NumericKeypad
        label="Bàn phím số"
        backspaceLabel="Xóa một số"
        digitLabel={(key) => (key === '000' ? 'Ba số không' : key)}
        quick={QUICK_AMOUNTS}
        onInput={(input) => {
          setTyped((current) => apply(current, input));
        }}
      />
    </div>
  );
}

export function PosSection(): ReactNode {
  return (
    <>
      <Block title="ProductTile (ô cuối: hết hàng)">
        <Tiles />
      </Block>
      <Block title="OrderLine (dòng đầu đã gửi bếp)">
        <Lines />
      </Block>
      <Block title="NumericKeypad · MoneyDisplay (gõ số hoặc bấm phím)">
        <Keypad />
      </Block>
    </>
  );
}
