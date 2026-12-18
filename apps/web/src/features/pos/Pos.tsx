import type { ReactNode } from 'react';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { BranchView } from './BranchView';
import { Sales } from './Sales';
import type { Access } from './data';
import './pos.css';

type PosProps = Access & { route: string; branchId?: string };

export function Pos({ route, branchId, ...access }: PosProps): ReactNode {
  const serving = route === ROUTES.serve;
  return (
    <section className="pos">
      <nav className="pos-row" aria-label={t('pos')}>
        <a href={ROUTES.pos} aria-current={serving ? undefined : 'page'}>
          {t('tables')}
        </a>
        <a href={ROUTES.serve} aria-current={serving ? 'page' : undefined}>
          {t('serve')}
        </a>
      </nav>
      {route === ROUTES.pos || serving ? (
        <BranchView access={access} serving={serving} branchId={branchId} />
      ) : (
        sales(route, access)
      )}
    </section>
  );
}

function sales(route: string, access: Access) {
  const id = z
    .string()
    .uuid()
    .safeParse(route.slice(ROUTES.order('').length));
  return id.success ? <Sales key={id.data} id={id.data} access={access} /> : t('invalid');
}
