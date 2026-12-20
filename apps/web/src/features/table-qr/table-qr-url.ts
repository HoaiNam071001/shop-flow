import { ROUTES } from '@/app/routes';

/** The address a guest opens by scanning the table's QR: this web app, at the table's route. */
export function tableQrUrl(token: string, location: Pick<Location, 'origin' | 'pathname'>): string {
  return `${location.origin}${location.pathname}${ROUTES.tableOrder(token)}`;
}
