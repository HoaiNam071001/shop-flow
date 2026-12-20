import type { ReactNode } from 'react';

import { cx } from '@/lib/cx';
const paths = {
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-3.5-3.5'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  'arrow-up': ['M12 19V5', 'M5 12l7-7 7 7'],
  'arrow-down': ['M12 5v14', 'M5 12l7 7 7-7'],
  'chevron-down': ['M6 9l6 6 6-6'],
  'chevron-right': ['M9 6l6 6-6 6'],
  'chevron-left': ['M15 6l-6 6 6 6'],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10 21h4'],
  more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  edit: ['M4 20h4L19 9l-4-4L4 16v4z', 'M13.5 6.5l4 4'],
  print: ['M7 9V3h10v6', 'M7 17H4v-7h16v7h-3', 'M7 14h10v7H7z'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8h.01'],
  alert: ['M12 3l10 18H2L12 3z', 'M12 10v4', 'M12 17h.01'],
  success: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M8 12.5l2.5 2.5L16 9.5'],
  store: ['M4 9l1.5-5h13L20 9', 'M4 9h16v11H4z', 'M9 20v-6h6v6'],
  cart: ['M3 4h2l2 11h11l2-8H6.5', 'M9 20h.01', 'M17 20h.01'],
  chart: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  image: ['M3 4h18v16H3z', 'M10 10a1 1 0 1 0-2 0 1 1 0 0 0 2 0z', 'm3 17 5-4 4 3 4-5 5 5'],
  box: ['M3 7l9-4 9 4-9 4-9-4z', 'M3 7v10l9 4 9-4V7', 'M12 11v10'],
  users: [
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    'M2 21c0-4 3-6 7-6s7 2 7 6',
    'M17 3.5a4 4 0 0 1 0 7',
    'M22 21c0-3-1.5-5-4-5.7',
  ],
  settings: [
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    'M19 12l2-1-1-3-2 .2-1.3-1.3.2-2-3-1-1 2h-1.8l-1-2-3 1 .2 2L6 7.2 4 7l-1 3 2 1v1.8l-2 1 1 3 2-.2 1.3 1.3-.2 2 3 1 1-2h1.8l1 2 3-1-.2-2 1.3-1.3 2 .2 1-3-2-1z',
  ],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  receipt: ['M6 3h12v18l-3-2-3 2-3-2-3 2V3z', 'M9 8h6', 'M9 12h6'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  layers: ['M12 3l9 5-9 5-9-5z', 'M3 13l9 5 9-5'],
  sliders: [
    'M4 6h10',
    'M18 6h2',
    'M4 12h4',
    'M12 12h8',
    'M4 18h12',
    'M14 4v4',
    'M8 10v4',
    'M16 16v4',
  ],
  price: ['M12 3v18', 'M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H7'],
  tag: ['M3 12V3h9l9 9-9 9z', 'M7.5 7.5h.01'],
  copy: ['M8 8h13v13H8z', 'M16 5V3H3v13h2'],
  'wifi-off': [
    'M3 3l18 18',
    'M2 8a15 15 0 0 1 3-2',
    'M9 5a15 15 0 0 1 13 3',
    'M5 12a10 10 0 0 1 5-2',
    'M15 10l4 2',
    'M8 16q4-3 8 0',
    'M12 20h.01',
  ],
  monitor: ['M2 3h20v14H2z', 'M12 17v4', 'M7 21h10'],
  kitchen: ['M6 14a5 5 0 0 1 1-10 6 6 0 0 1 10 0 5 5 0 0 1 1 10v7H6z', 'M6 17h12'],
  grid: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M3 14h7v7H3z', 'M14 14h7v7h-7z'],
};
const registry = {
  ...paths,
  close: paths.x,
  dots: paths.more,
  moon: ['M20 14A9 9 0 0 1 10 4a9 9 0 1 0 10 10Z'],
  user: ['M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 7 0 0 1 16 0'],
};
const defaultSize = 16;
export type IconProps = {
  name: keyof typeof registry;
  label?: string;
  size?: number;
  className?: string;
};
export function Icon({ name, label, size = defaultSize, className }: IconProps): ReactNode {
  return (
    <svg
      className={cx('sf-icon', className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label}
    >
      {registry[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
