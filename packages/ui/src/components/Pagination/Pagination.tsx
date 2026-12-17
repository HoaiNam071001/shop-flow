import { Fragment, type ReactNode } from 'react';

import { Button } from '@/components/Button/Button';
import { Icon } from '@/components/Icon/Icon';
import { IconButton } from '@/components/IconButton/IconButton';
import { useValue } from '@/lib/useValue';

export type PaginationProps = {
  label: string;
  previousLabel: string;
  nextLabel: string;
  pageCount: number;
  page?: number;
  defaultPage?: number;
  onChange?: (page: number) => void;
};

const first = 1;

function visiblePages(page: number, last: number): number[] {
  const pages = [first, page - 1, page, page + 1, last];
  return [...new Set(pages.filter((p) => p >= first && p <= last))];
}

export function Pagination(props: PaginationProps): ReactNode {
  const { label, previousLabel, nextLabel, pageCount, page, defaultPage, onChange } = props;
  const [value, change] = useValue(
    { label, value: page, defaultValue: defaultPage, onChange },
    first,
  );
  const last = Math.max(first, pageCount);
  const current = Math.max(first, Math.min(last, value));
  function renderPage(number: number, index: number, pages: number[]): ReactNode {
    const previous = pages[index - 1] ?? first;
    return (
      <Fragment key={number}>
        {number > previous + 1 ? <Icon name="more" /> : null}
        <Button
          className="sf-page"
          variant="ghost"
          aria-current={number === current ? 'page' : undefined}
          onClick={() => {
            change(number);
          }}
        >
          {number}
        </Button>
      </Fragment>
    );
  }
  return (
    <nav className="sf-pager" aria-label={label}>
      <IconButton
        variant="ghost"
        icon="chevron-left"
        label={previousLabel}
        disabled={current === first}
        onClick={() => {
          change(current - 1);
        }}
      />
      {visiblePages(current, last).map(renderPage)}
      <IconButton
        variant="ghost"
        icon="chevron-right"
        label={nextLabel}
        disabled={current === last}
        onClick={() => {
          change(current + 1);
        }}
      />
    </nav>
  );
}
