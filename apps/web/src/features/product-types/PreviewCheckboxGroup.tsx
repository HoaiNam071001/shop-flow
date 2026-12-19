import type { DropdownOption } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { CheckboxGroup } from '@/components/CheckboxGroup';

type Props = { label: string; options: DropdownOption[] };

export function PreviewCheckboxGroup({ label, options }: Props): ReactNode {
  const [selected, setSelected] = useState<string[]>([]);
  const value = selected.filter((item) => options.some((option) => option.value === item));
  return <CheckboxGroup {...{ label, options, value }} onChange={setSelected} />;
}
