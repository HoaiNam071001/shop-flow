import type { PriceBook } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { BookEditor } from './BookEditor';
import { PriceItems } from './PriceItems';
import { localDate } from './prices';
type Props = {
  book: PriceBook;
  token: string;
  userId: string;
  branches: string[];
  expanded: boolean;
  toggle: () => void;
};
export function BookRow({ book, token, userId, branches, expanded, toggle }: Props): ReactNode {
  return (
    <section key={book.id}>
      <h2>{book.name}</h2>
      <p>
        {book.branchId ?? t('allBranches')} · {t('priority')} {book.priority} ·{' '}
        {t(book.isActive ? 'enabled' : 'inactive')}
      </p>
      <p>
        {t('starts')} {book.validFrom ? localDate(book.validFrom) : t('unlimited')} · {t('ends')}{' '}
        {book.validTo ? localDate(book.validTo) : t('unlimited')}
      </p>
      <button aria-expanded={expanded} onClick={toggle}>
        {t('editEntry')}
      </button>
      {expanded ? (
        <>
          <BookEditor token={token} branches={branches} book={book} />
          <PriceItems token={token} userId={userId} id={book.id} />
        </>
      ) : null}
    </section>
  );
}
