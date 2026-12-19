import { Dropdown, type DropdownOption } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

type Props = { label: string; options: DropdownOption[] };

export function PreviewChoice({ label, options }: Props): ReactNode {
  const [value, setValue] = useState('');
  return (
    <Dropdown
      label={label}
      options={options}
      value={value}
      placeholder={t('productTypes.choose')}
      onChange={setValue}
    />
  );
}
