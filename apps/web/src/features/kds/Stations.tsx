import { categorySchema, type Station } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';
import { getJson } from '@/lib/api-client';
import { API_PREFIX } from '@/lib/api-constants';
import type { Access } from '@/lib/pages';

import { StationForm } from './StationForm';
const CATEGORIES = API_PREFIX + '/catalog/categories';
type Props = { access: Access; path: string; list: Station[] };
export function Stations({ access, path, list }: Props): ReactNode {
  const [id, pick] = useState('');
  const station = list.find((s) => s.id === id);
  const categories = useQuery({
    queryKey: [CATEGORIES, access.userId],
    queryFn: ({ signal }) =>
      getJson(CATEGORIES, categorySchema.array(), { token: access.token, signal }),
  });
  return (
    <div className="kds-admin">
      <aside>
        <Button
          onClick={() => {
            pick('');
          }}
        >
          {t('newStation')}
        </Button>
        {!list.length && t('noData')}
        {list.map((s) => (
          <Button
            key={s.id}
            variant={s.id === id ? 'primary' : 'secondary'}
            onClick={() => {
              pick(s.id);
            }}
          >
            {s.name} {s.isDefault && t('stationDefault')} {!s.isActive && t('inactive')}
          </Button>
        ))}
      </aside>
      {categories.isPending && t('loading')}
      {categories.isError && <p role="alert">{t('auth.error.generic')}</p>}
      {categories.isSuccess && (
        <StationForm
          key={id}
          station={station}
          categories={categories.data}
          access={access}
          path={path}
          pick={pick}
        />
      )}
    </div>
  );
}
