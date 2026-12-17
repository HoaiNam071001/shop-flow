import { priceBookPageSchema } from '@shopflow/contracts';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import { BookEditor } from './BookEditor';
import { BookRow } from './BookRow';
import { all, type Access } from './data';
import { books } from './prices';
export function PriceBooksPage({ userId, token, branchIds = [] }: Access): ReactNode {
  const [selected, setSelected] = useState<string>();
  const query = useQuery({
    queryKey: [books, userId],
    queryFn: ({ signal }) => all(books, priceBookPageSchema, { token, signal }),
  });
  if (query.isPending) {
    return <p>{t('loading')}</p>;
  }
  if (query.isError) {
    return <p role="alert">{t('failed')}</p>;
  }
  const branches = [
    ...new Set([
      ...branchIds,
      ...query.data.flatMap((book) => (book.branchId ? [book.branchId] : [])),
    ]),
  ];
  return (
    <>
      <h1>{t('books')}</h1>
      <small>{t('branchHint')}</small>
      <BookEditor token={token} branches={branches} />
      {!query.data.length ? <p>{t('noRecords')}</p> : null}
      {query.data.map((book) => (
        <BookRow
          key={book.id}
          {...{ book, token, userId, branches }}
          expanded={selected === book.id}
          toggle={() => {
            setSelected(selected === book.id ? undefined : book.id);
          }}
        />
      ))}
    </>
  );
}
