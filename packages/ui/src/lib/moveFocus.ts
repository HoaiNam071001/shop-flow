import type { KeyboardEvent } from 'react';
export function moveFocus(event: KeyboardEvent<HTMLElement>): void {
  const controls = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(
      'button:enabled, input[type="radio"]:enabled',
    ),
  );
  const current = controls.findIndex((item) => item === event.target);
  const last = controls.length - 1;
  const role = event.currentTarget.getAttribute('role');
  const positions: Record<string, number> = {
    Home: 0,
    End: last,
  };
  if (role !== 'menu') {
    positions.ArrowRight = (current + 1) % controls.length;
    positions.ArrowLeft = current === 0 ? last : current - 1;
  }
  if (role === 'radiogroup' || role === 'menu') {
    positions.ArrowDown = (current + 1) % controls.length;
    positions.ArrowUp = current === 0 ? last : current - 1;
  }
  const next = controls[positions[event.key] ?? -1];
  if (next) {
    event.preventDefault();
    next.focus();
    if (role !== 'menu') {
      next.click();
    }
  }
}
