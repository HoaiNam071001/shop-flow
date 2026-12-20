import type { PriceBookListRow as Book, PriceBookStatus } from '@shopflow/contracts';
import { Badge, Button, type Tone } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t, tf, type MessageKey } from '@/i18n';

import { PriceConflict } from './PriceConflict';
import { canEditBook, type PriceBookAccess } from './price-book-access';
import { displayDate } from './price-book-form';
import styles from './price-books.module.css';

type Props = {
  book: Book;
  access: PriceBookAccess;
  toggle: (book: Book) => void;
  pending: boolean;
};
const tones: Record<PriceBookStatus, Tone> = {
  active: 'success',
  off: 'neutral',
  expired: 'warning',
  upcoming: 'info',
};
const states: Record<PriceBookStatus, MessageKey> = {
  active: 'prices.active',
  off: 'prices.off',
  expired: 'prices.expiredBadge',
  upcoming: 'prices.upcoming',
};

function scopeName(branchId: string | null, access: PriceBookAccess): string {
  if (branchId === null) {
    return t('prices.common');
  }
  return access.branches.find(({ id }) => id === branchId)?.name ?? branchId;
}

function validity(book: Book): string {
  return tf('prices.range', {
    from: book.validFrom ? displayDate(book.validFrom) : t('prices.unlimitedStart'),
    to: book.validTo ? displayDate(book.validTo) : t('prices.unlimitedEnd'),
  });
}

export function PriceBookListRow({ book, access, toggle, pending }: Props): ReactNode {
  const writable = canEditBook(access, book.branchId);
  const label = book.isActive ? 'prices.turnOffLabel' : 'prices.turnOnLabel';
  return (
    <tr>
      <th scope="row">
        <a href={ROUTES.priceBook(book.id)}>{book.name}</a>
      </th>
      <td>{scopeName(book.branchId, access)}</td>
      <td>
        {validity(book)}
        <div className={styles.badges}>
          <Badge tone={tones[book.status]}>{t(states[book.status])}</Badge>
          <PriceConflict book={book} />
        </div>
      </td>
      <td className={styles.num}>{book.priority.toLocaleString('vi-VN')}</td>
      <td className={styles.num}>{book.itemCount.toLocaleString('vi-VN')}</td>
      <td>
        <Button
          size="sm"
          variant="secondary"
          aria-label={tf(label, { name: book.name })}
          disabled={!writable || pending}
          onClick={() => {
            toggle(book);
          }}
        >
          {t(book.isActive ? 'prices.turnOff' : 'prices.turnOn')}
        </Button>
        {!writable && (
          <small className={styles.sub}>
            {t(access.manage && book.branchId === null ? 'prices.organization' : 'prices.readOnly')}
          </small>
        )}
      </td>
    </tr>
  );
}
