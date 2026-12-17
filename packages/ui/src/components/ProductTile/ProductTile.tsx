import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { Badge } from '@/components/Badge/Badge';
import { categoryColors, type CategoryColor } from '@/lib/category';
import { initials as nameInitials } from '@/lib/initials';

export type ProductTileProps = {
  name: string;
  price: number;
  note?: string;
  category?: CategoryColor;
  initials?: string;
  onClick?: () => void;
} & ({ out?: false; outLabel?: string } | { out: boolean; outLabel: string });

export function ProductTile(props: ProductTileProps): ReactNode {
  const { name, price, note, category, initials, out, outLabel, onClick } = props;
  const { tint, ink } = categoryColors(category);
  const chip = out ? undefined : { backgroundColor: tint, color: ink };
  return (
    <button
      type="button"
      className="sf-tile"
      // Stay focusable when out of stock so keyboard and screen-reader users still find the item.
      aria-disabled={out === true ? true : undefined}
      onClick={out === true ? undefined : onClick}
    >
      <span className="sf-tile-chip" style={chip} aria-hidden="true">
        {initials ?? nameInitials(name)}
      </span>
      <span className="sf-tile-name">{name}</span>{' '}
      {note ? <span className="sf-hint">{note}</span> : null}{' '}
      <span className="sf-tile-foot">
        <span className="sf-num sf-price">{formatMoney(price)}</span>{' '}
        {out ? <Badge tone="danger">{outLabel}</Badge> : null}
      </span>
    </button>
  );
}
