import { PRODUCT_STATUSES, type Category } from '@shopflow/contracts';
import { Button, Select, Sheet } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

type Props = {
  open: boolean;
  onClose: () => void;
  status: string;
  category: string;
  setStatus: (s: string) => void;
  setCategory: (s: string) => void;
  categories: Category[];
};

/** Product list filters in a side sheet. Changes apply at once; the sheet only groups them. */
export function ListFilters(props: Props): ReactNode {
  const { open, onClose, status, category, setStatus, setCategory, categories } = props;
  const all = { value: '', label: t('all') };
  const footer = (
    <>
      <Button
        disabled={status === '' && category === ''}
        onClick={() => {
          setStatus('');
          setCategory('');
        }}
      >
        {t('catalog.clearFilters')}
      </Button>
      <Button variant="primary" onClick={onClose}>
        {t('catalog.done')}
      </Button>
    </>
  );
  return (
    <Sheet
      open={open}
      title={t('catalog.filters')}
      closeLabel={t('close')}
      onClose={onClose}
      footer={footer}
    >
      <Select
        label={t('status')}
        value={status}
        options={[all, ...PRODUCT_STATUSES.map((s) => ({ value: s, label: t(s) }))]}
        onChange={(event) => {
          setStatus(event.target.value);
        }}
      />
      <Select
        label={t('category')}
        value={category}
        options={[all, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
        onChange={(event) => {
          setCategory(event.target.value);
        }}
      />
    </Sheet>
  );
}
