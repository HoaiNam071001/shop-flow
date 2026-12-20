import type { PriceLine } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { PriceBulkDialog } from './PriceBulkDialog';
import type { PriceLineDialog } from './PriceLineSection';
import { PricePasteDialog } from './PricePasteDialog';
import { PriceVariantPicker } from './PriceVariantPicker';
import type { PriceBookAccess } from './price-book-access';
import type { LinesState } from './use-price-lines';

type Props = {
  type: PriceLineDialog;
  state: LinesState;
  access: PriceBookAccess;
  done: (lines?: PriceLine[]) => void;
};

export function PriceLineDialogs({ type, state, access, done }: Props): ReactNode {
  const close = (): void => {
    done();
  };
  switch (type) {
    case 'pick':
      return (
        <PriceVariantPicker
          access={access}
          existing={new Set(state.lines.map(({ variantId }) => variantId))}
          close={close}
          onApply={done}
        />
      );
    case 'paste':
      return <PricePasteDialog token={access.token} close={close} onApply={done} />;
    case 'bulk':
      return (
        <PriceBulkDialog
          lines={state.lines.filter(({ variantId }) => state.selected.includes(variantId))}
          close={close}
          onApply={done}
        />
      );
  }
}
