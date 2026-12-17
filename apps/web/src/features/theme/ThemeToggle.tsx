import { Button } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { useTheme } from './use-theme';

export function ThemeToggle(): ReactNode {
  const { theme, toggle } = useTheme();
  return (
    <Button variant="ghost" size="sm" onClick={toggle}>
      {theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
    </Button>
  );
}
