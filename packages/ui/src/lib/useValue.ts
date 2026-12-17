import { useState } from 'react';
export type ValueProps<T> = {
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  disabled?: boolean;
  label: string;
};
export function useValue<T, F extends T | undefined>(
  { value, defaultValue, onChange }: ValueProps<T>,
  fallback: F,
): [T | F, (next: T) => void] {
  const [local, setLocal] = useState<T | F>(defaultValue ?? fallback);
  function change(next: T): void {
    if (value === undefined) {
      setLocal(next);
    }
    onChange?.(next);
  }
  return [value ?? local, change];
}
