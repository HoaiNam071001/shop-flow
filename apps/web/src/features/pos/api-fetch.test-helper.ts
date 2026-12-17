import { env } from '@/config/env';
import { API_PREFIX } from '@/lib/api-constants';
type Respond = (path: string, init: RequestInit) => Response;
const base = env.VITE_API_URL + API_PREFIX + '/';
export function posApi(respond: Respond): Respond {
  return (url, init) =>
    url.startsWith(base)
      ? respond(url.slice(base.length), init)
      : new Response(null, { status: 404 });
}
