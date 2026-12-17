import { useState, type ReactNode } from 'react';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { Floor } from './Floor';
import { Sales } from './Sales';
import type { Access } from './data';
import './pos.css';
export function Pos({
  branchIds,
  route,
  ...access
}: Access & { branchIds: string[]; route: string }): ReactNode {
  const [selected, pick] = useState('');
  const branch = branchIds.find((id) => id === selected) ?? branchIds[0];
  const id = z
    .string()
    .uuid()
    .safeParse(route.slice(ROUTES.order('').length));
  if (!branch) {
    return <p>{t('noBranch')}</p>;
  }
  return (
    <section className="pos">
      {route === ROUTES.pos ? (
        <>
          <div className="pos-row">
            <h2>{t('tables')}</h2>
            {branchIds.length > 1 && (
              <select
                aria-label={t('branch')}
                value={branch}
                onChange={(e) => {
                  pick(e.target.value);
                }}
              >
                {branchIds.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            )}
          </div>
          <Floor key={branch} branchId={branch} access={access} />
        </>
      ) : (
        <>
          <a href={ROUTES.pos}>{t('tables')}</a>
          {id.success ? (
            <Sales key={id.data} id={id.data} access={access} branches={branchIds} />
          ) : (
            t('invalid')
          )}
        </>
      )}
    </section>
  );
}
