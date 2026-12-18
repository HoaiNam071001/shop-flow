import { IconButton } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { useTheme } from './use-theme';

export function ThemeToggle(): ReactNode {
  const { theme, toggle } = useTheme();
  return (
    <IconButton
      icon="moon"
      variant="ghost"
      label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
      onClick={toggle}
    />
  );
}
