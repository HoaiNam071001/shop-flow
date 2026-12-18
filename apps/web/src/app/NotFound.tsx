import { type ReactNode } from 'react';

import { ErrorPage } from '@/components/ErrorPage';
import { ThemeToggle } from '@/features/theme';

import { ROUTES } from './routes';

/** C05 404: no screen at this address. */
export function NotFound(): ReactNode {
  return <ErrorPage kind="notFound" homeHref={ROUTES.home} corner={<ThemeToggle />} />;
}
