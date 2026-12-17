import type { ReactNode } from 'react';

import { Toggle, type ToggleProps } from '@/components/Toggle';
type WithBooleanChange<T> = T extends ToggleProps
  ? Omit<T, 'onChange'> & { onChange?: (checked: boolean) => void }
  : never;
export type SwitchProps = WithBooleanChange<ToggleProps>;
export function Switch({ onChange, ...rest }: SwitchProps): ReactNode {
  return (
    <Toggle
      {...rest}
      switchRole
      onChange={(event) => {
        onChange?.(event.currentTarget.checked);
      }}
    />
  );
}
