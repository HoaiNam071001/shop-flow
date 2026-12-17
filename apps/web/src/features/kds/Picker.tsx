import type { ReactNode } from 'react';

import { t } from '@/i18n';
type Props = {
  title: string;
  list: { id: string; name: string }[];
  value: string;
  pick: (id: string) => void;
  all?: boolean;
};
export function Picker({ title, list, value, pick, all }: Props): ReactNode {
  return (
    <select
      aria-label={title}
      value={value}
      onChange={(e) => {
        pick(e.target.value);
      }}
    >
      {all && <option value="">{t('allStations')}</option>}
      {list.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </select>
  );
}
