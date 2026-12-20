import type { PriceBookListRow } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useId, useState, type ReactNode } from 'react';

import { t, tf } from '@/i18n';

import styles from './price-books.module.css';

export function PriceConflict({ book }: { book: PriceBookListRow }): ReactNode {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const other = book.conflict;
  if (!other) {
    return null;
  }
  const winner = book.id < other.id ? book : other;
  const message = tf('prices.conflictText', {
    name: other.name,
    sku: other.sku,
    id: winner.id,
    winner: winner.name,
  });
  return (
    <div>
      <Button
        size="sm"
        variant="secondary"
        title={message}
        aria-expanded={expanded}
        aria-controls={id}
        aria-describedby={expanded ? id : undefined}
        onClick={() => {
          setExpanded(!expanded);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setExpanded(false);
          }
        }}
      >
        {t('prices.conflict')}
      </Button>
      <span
        role="tooltip"
        id={id}
        hidden={!expanded}
        className={expanded ? styles.conflict : undefined}
      >
        {message}
      </span>
    </div>
  );
}
