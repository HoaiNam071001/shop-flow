import { priceBookSchema } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { PriceBookDetailView } from './PriceBookDetailView';
import { PriceBookEditor } from './PriceBookEditor';
import { PriceBookList } from './PriceBookList';
import { PriceNotices } from './PriceNotices';
import type { PriceBookAccess, PriceBookFrame } from './price-book-access';
import { usePriceNotice } from './use-price-notice';

type Props = { route: string; access: PriceBookAccess; frame: PriceBookFrame };

function content({ route, access, frame }: Props, notify: (text: string) => void): ReactNode {
  if (route === ROUTES.priceBooks) {
    return <PriceBookList access={access} frame={frame} />;
  }
  if (route === ROUTES.createPriceBook) {
    return access.manage ? (
      <PriceBookEditor key={route} {...{ route, access, frame, notify }} />
    ) : (
      frame(null, <p>{t('denied')}</p>)
    );
  }
  const id = priceBookSchema
    .innerType()
    .shape.id.safeParse(route.slice(ROUTES.priceBook('').length));
  return id.success ? (
    <PriceBookDetailView key={route} {...{ route, access, frame, notify }} id={id.data} />
  ) : (
    frame(null, <p role="alert">{t('prices.detailError')}</p>)
  );
}

export function PriceBooksScreen(props: Props): ReactNode {
  const { notice, notify } = usePriceNotice();
  return (
    <>
      {content(props, notify)}
      <PriceNotices notice={notice} />
    </>
  );
}
