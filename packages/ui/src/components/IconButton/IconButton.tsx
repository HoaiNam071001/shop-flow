import type { ReactNode, ButtonHTMLAttributes } from 'react';

import { Icon } from '@/components/Icon/Icon';
import type { IconProps } from '@/components/Icon/Icon';
import { cx } from '@/lib/cx';
const sizes = { sm: 16, md: 16, lg: 20 };
export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconProps['name'];
  label: string;
  variant?: 'default' | 'ghost';
  size?: keyof typeof sizes;
};
export function IconButton({
  icon,
  label,
  variant,
  size = 'md',
  className,
  ...rest
}: IconButtonProps): ReactNode {
  return (
    <button
      type="button"
      title={label}
      {...rest}
      aria-label={label}
      className={cx(
        'sf-iconbtn',
        'sf-iconbtn-' + size,
        variant === 'ghost' && 'sf-iconbtn-ghost',
        className,
      )}
    >
      <Icon name={icon} size={sizes[size]} />
    </button>
  );
}
