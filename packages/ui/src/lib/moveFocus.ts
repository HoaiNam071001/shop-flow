import type { KeyboardEvent } from 'react';
export function moveFocus(event: KeyboardEvent<HTMLDivElement>): void {
  const controls = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'),
  );
  const current = controls.findIndex((item) => item === event.target);
  const last = controls.length - 1;
  const positions: Record<string, number> = {
    Home: 0,
    End: last,
    ArrowRight: (current + 1) % controls.length,
    ArrowLeft: current === 0 ? last : current - 1,
  };
  if (event.currentTarget.getAttribute('role') === 'radiogroup') {
    positions.ArrowDown = (current + 1) % controls.length;
    positions.ArrowUp = current === 0 ? last : current - 1;
  }
  const next = controls[positions[event.key] ?? -1];
  if (next) {
    event.preventDefault();
    next.focus();
    next.click();
  }
}
