import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import type { Controls } from './Sales';
import { Tile } from './Tile';
import { menu, type Access } from './data';
export function Menu({ access, controls }: { access: Access; controls: Controls }): ReactNode {
  const [category, set] = useState('');
  const query = useQuery({
    queryKey: ['pos-menu', access.userId],
    queryFn: ({ signal }) => menu({ signal, token: access.token }),
  });
  if (query.isPending) {
    return t('loading');
  }
  if (query.isError) {
    return t('auth.error.generic');
  }
  const data = query.data;
  const products = data.products.filter((p) => !category || p.categoryId === category);
  return (
    <section className="pos-menu">
      <nav className="pos-row">
        {[{ id: '', name: t('all') }, ...data.categories].map((c) => (
          <button
            key={c.id}
            aria-pressed={c.id === category}
            onClick={() => {
              set(c.id);
            }}
          >
            {c.name}
          </button>
        ))}
      </nav>
      <div className="pos-grid">
        {!products.length && t('empty')}
        {products.map((product) => (
          <Tile key={product.id} {...{ access, controls, data, product }} />
        ))}
      </div>
    </section>
  );
}
