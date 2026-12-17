import type { Category } from '@shopflow/contracts';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import { CategoryEditor } from './CategoryEditor';
import styles from './catalog.module.css';
import { useCategories, type Access } from './data';

function flatten(
  rows: Category[],
  parent: string | null = null,
  depth = 0,
): { row: Category; depth: number }[] {
  return rows
    .filter((row) => row.parentId === parent)
    .flatMap((row) => [{ row, depth }, ...flatten(rows, row.id, depth + 1)]);
}
export function CategoriesPage(access: Access): ReactNode {
  const query = useCategories(access);
  const [selected, setSelected] = useState<string>();
  if (query.isPending) {
    return <p>{t('loading')}</p>;
  }
  if (query.isError) {
    return <p role="alert">{t('failed')}</p>;
  }
  const rows = flatten(query.data);
  return (
    <>
      <h1>{t('category')}</h1>
      <CategoryEditor token={access.token} rows={query.data} />
      {!rows.length ? <p>{t('noRecords')}</p> : null}
      {rows.map(({ row, depth }) => (
        <div key={row.id} style={{ marginInlineStart: `calc(${String(depth)} * var(--space-4))` }}>
          <div className={styles.row}>
            <button
              aria-expanded={selected === row.id}
              onClick={() => {
                setSelected(selected === row.id ? undefined : row.id);
              }}
            >
              {row.name}
            </button>
            {!row.isActive ? t('inactive') : null}
          </div>
          {selected === row.id ? (
            <CategoryEditor token={access.token} rows={query.data} row={row} />
          ) : null}
        </div>
      ))}
    </>
  );
}
