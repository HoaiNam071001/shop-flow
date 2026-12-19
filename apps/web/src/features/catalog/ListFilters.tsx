import { PRODUCT_STATUSES, type Category } from '@shopflow/contracts';
import { Dropdown } from '@shopflow/ui';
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
      <Dropdown
        label={t('status')}
        value={status}
        onChange={setStatus}
        options={[
          { value: '', label: t('all') },
          ...PRODUCT_STATUSES.map((s) => ({ value: s, label: t(s) })),
        ]}
      />
      <Dropdown
        label={t('category')}
        value={category}
        onChange={setCategory}
        options={[
          { value: '', label: t('all') },
          ...categories.map((c) => ({ value: c.id, label: c.name })),
        ]}
      />
    </div>
  );
}
