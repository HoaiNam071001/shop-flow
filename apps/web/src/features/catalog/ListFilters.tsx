import { PRODUCT_STATUSES, type Category } from '@shopflow/contracts';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './catalog.module.css';
type Props = {
  status: string;
  category: string;
  setStatus: (s: string) => void;
  setCategory: (s: string) => void;
  categories: Category[];
};
export function ListFilters({
  status,
  category,
  setCategory,
  setStatus,
  categories,
}: Props): ReactNode {
  return (
    <div className={styles.row}>
      <label>
        {t('status')}
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
          }}
        >
          <option value="">{t('all')}</option>
          {PRODUCT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(s)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('category')}
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
          }}
        >
          <option value="">{t('all')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
