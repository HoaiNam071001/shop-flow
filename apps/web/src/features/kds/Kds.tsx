import { branchPageSchema, stationPageSchema } from '@shopflow/contracts';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';
import { branchesPath, pages, type Access } from '@/lib/pages';

import { Board } from './Board';
import { Picker } from './Picker';
import { Stations } from './Stations';
import './kds.css';
const STORAGE = 'shopflow.kds.selection.';
const selection = z.object({
  branchId: z.string().uuid(),
  stationId: z.union([z.string().uuid(), z.literal('')]),
});
function read(key: string) {
  try {
    return selection.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null')).data;
  } catch {
    return undefined;
  }
}
function chooseBranch(list: { id: string }[], id?: string) {
  return (list.find((b) => b.id === id) ?? list[0])?.id ?? '';
}
function useSelection(access: Access) {
  const { userId, token } = access;
  const key = STORAGE + userId;
  const [saved, set] = useState(() => read(key));
  const branches = useQuery({
    queryKey: [branchesPath, userId],
    queryFn: ({ signal }) => pages(branchesPath, branchPageSchema, { token, signal }),
  });
  const branchId = chooseBranch(branches.data ?? [], saved?.branchId);
  const path = branchesPath + '/' + branchId + '/stations';
  const stations = useQuery({
    queryKey: [path, userId],
    enabled: Boolean(branchId),
    queryFn: ({ signal }) => pages(path, stationPageSchema, { token, signal }),
  });
  const active = stations.data?.filter((s) => s.isActive) ?? [];
  const stationId =
    saved?.branchId === branchId ? (active.find((s) => s.id === saved.stationId)?.id ?? '') : '';
  function pick(branchId: string, stationId = '') {
    const value = { branchId, stationId };
    set(value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      return;
    }
  }
  return { branches, stations, active, path, branchId, stationId, pick };
}
export function Kds({ access, admin }: { access: Access; admin: boolean }): ReactNode {
  const { branches, stations, active, path, branchId, stationId, pick } = useSelection(access);
  if (branches.isPending) {
    return t('loading');
  }
  if (branches.isError) {
    return <p role="alert">{t('auth.error.generic')}</p>;
  }
  if (!branchId) {
    return t('noBranch');
  }
  const { link, label, title } = navigation(admin);
  return (
    <section className="kds">
      <nav>
        <h2>{t(title)}</h2>
        <Picker title={t('branch')} list={branches.data} value={branchId} pick={pick} />{' '}
        {!admin && (
          <Picker
            title={t('station')}
            list={active}
            value={stationId}
            pick={(id) => {
              pick(branchId, id);
            }}
            all
          />
        )}
        <a href={link}>{t(label)}</a>
      </nav>
      {stations.isPending && t('loading')}
      {stations.isError && <p role="alert">{t('auth.error.generic')}</p>}
      {stations.isSuccess &&
        (admin ? (
          <Stations key={path} access={access} path={path} list={stations.data} />
        ) : (
          <Board key={path + stationId} access={access} branchId={branchId} stationId={stationId} />
        ))}
    </section>
  );
}
function navigation(admin: boolean) {
  return admin
    ? ({ link: ROUTES.kds, label: 'kds', title: 'stations' } as const)
    : ({ link: ROUTES.kdsStations, label: 'stations', title: 'kds' } as const);
}
