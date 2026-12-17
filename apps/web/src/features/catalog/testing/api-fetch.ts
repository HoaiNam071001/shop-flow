import { env } from '@/config/env';
import { API_PREFIX } from '@/lib/api-constants';

type Respond = (url: string, init: RequestInit) => Response;

const NOT_FOUND = 404;
const CATALOG_BASE = `${env.VITE_API_URL}${API_PREFIX}/catalog/`;

/** Like the real API: a catalog call outside `/api/v1/catalog/` is a 404, whatever the test mocks. */
export function catalogApi(respond: Respond): Respond {
  return (url, init) =>
    url.startsWith(CATALOG_BASE) ? respond(url, init) : new Response(null, { status: NOT_FOUND });
}
