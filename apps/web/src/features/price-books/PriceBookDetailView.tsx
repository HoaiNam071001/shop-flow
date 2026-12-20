import type { ReactNode } from 'react';

import { PriceBookEditor } from './PriceBookEditor';
import { PriceLoadState } from './PriceLoadState';
import type { PriceBookFrame } from './price-book-access';
import { usePriceDetail } from './price-queries';
import type { EditorProps } from './use-price-editor';

type Props = Omit<EditorProps, 'book'> & { id: string; frame: PriceBookFrame };

export function PriceBookDetailView({ id, frame, ...props }: Props): ReactNode {
  const detail = usePriceDetail(props.access, id);
  if (!detail.data) {
    return frame(
      null,
      <PriceLoadState
        loading={detail.isPending}
        error={detail.isError ? 'prices.detailError' : undefined}
        retry={() => {
          void detail.refetch();
        }}
      />,
    );
  }
  return <PriceBookEditor frame={frame} {...props} book={detail.data} />;
}
