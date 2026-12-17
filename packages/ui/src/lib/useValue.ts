import { useState } from 'react';
export type ValueProps<T> = {
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  disabled?: boolean;
  label: string;
};
export function useValue<T>(
  { value, defaultValue, onChange }: ValueProps<T>,
  fallback: T,
): [T, (next: T) => void] {
  const [local, setLocal] = useState<T>(defaultValue ?? fallback);
  function change(next: T): void {
    if (value === undefined) {
      setLocal(next);
    }
    onChange?.(next);
  }
  return [value ?? local, change];
}
