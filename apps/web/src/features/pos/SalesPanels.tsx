import type { Order } from '@shopflow/contracts';
import { useSyncExternalStore, useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import { Cart } from './Cart';
import { Menu } from './Menu';
import type { Controls } from './Sales';
import type { Access } from './data';

type Props = { access: Access; controls: Controls; notice: boolean };
export function SalesPanels({ access, controls, notice }: Props): ReactNode {
  const { order } = controls;
  const phone = useSyncExternalStore(subscribe, isPhone);
  const [cart, showCart] = useState(false);
  return (
    <>
      {phone && (
        <nav className="pos-row">
          <button
            aria-pressed={!cart}
            onClick={() => {
              showCart(false);
            }}
          >
            {t('salesMenu')}
          </button>
          <button
            aria-pressed={cart}
            onClick={() => {
              showCart(true);
            }}
          >
            {cartLabel(order)}
          </button>
        </nav>
      )}
      <div className={phone ? 'pos-sales pos-sales-phone' : 'pos-sales'}>
        {(!phone || !cart) && <Menu access={access} controls={controls} />}
        {(!phone || cart) && (
          <Cart access={access} key={String(order.version) + String(notice)} {...controls} />
        )}
      </div>
    </>
  );
}

const PHONE = '(width < 48rem)';
function subscribe(update: () => void) {
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(PHONE) : undefined;
  media?.addEventListener('change', update);
  return () => {
    media?.removeEventListener('change', update);
  };
}
function isPhone() {
  return typeof window.matchMedia === 'function' && window.matchMedia(PHONE).matches;
}
function cartLabel(order: Order) {
  const count = order.items
    .filter((item) => item.status !== 'voided')
    .reduce((sum, item) => sum + item.quantity, 0);
  return t('cartCount').replace('{count}', String(count));
}
