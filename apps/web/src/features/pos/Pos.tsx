import { branchPageSchema } from '@shopflow/contracts';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { Floor } from './Floor';
import { Sales } from './Sales';
import { branchesPath, pages, type Access } from './data';
import './pos.css';

function useBranches(access: Access) {
  return useQuery({
    queryKey: [branchesPath, access.userId],
    queryFn: ({ signal }) => pages(branchesPath, branchPageSchema, { token: access.token, signal }),
  });
}

export function Pos({ route, ...access }: Access & { route: string }): ReactNode {
  const [selected, pick] = useState('');
  const branches = useBranches(access);
  const id = z
    .string()
    .uuid()
    .safeParse(route.slice(ROUTES.order('').length));
  if (route !== ROUTES.pos) {
    return (
      <section className="pos">
        <a href={ROUTES.pos}>{t('tables')}</a>
        {id.success ? <Sales key={id.data} id={id.data} access={access} /> : t('invalid')}
      </section>
    );
  }
  if (branches.isPending) {
    return t('loading');
  }
  if (branches.isError) {
    return <p role="alert">{t('auth.error.generic')}</p>;
  }
  const list = branches.data;
  const branch = list.find((b) => b.id === selected) ?? list[0];
  if (!branch) {
    return <p>{t('noBranch')}</p>;
  }
  return (
    <section className="pos">
      <div className="pos-row">
        <h2>{t('tables')}</h2>
        {list.length > 1 && (
          <select
            aria-label={t('branch')}
            value={branch.id}
            onChange={(e) => {
              pick(e.target.value);
            }}
          >
            {list.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <Floor key={branch.id} branchId={branch.id} access={access} />
    </section>
  );
}
