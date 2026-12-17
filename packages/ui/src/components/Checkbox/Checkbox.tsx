import type { ReactNode } from 'react';

import { Toggle, type ToggleProps } from '@/components/Toggle';
export type CheckboxProps = ToggleProps;
export function Checkbox(props: CheckboxProps): ReactNode {
  return <Toggle {...props} />;
}
