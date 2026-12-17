import { useSyncExternalStore } from 'react';
export const ROUTES = {
  home: '#/',
  kds: '#/kds',
  kdsStations: '#/kds/stations',
  pos: '#/pos',
  serve: '#/pos/serve',
  order: (id: string): string => `#/pos/orders/${id}`,
  categories: '#/categories',
  optionGroups: '#/option-groups',
  modifierGroups: '#/modifier-groups',
  priceBooks: '#/price-books',
  products: '#/products',
  create: '#/products/new',
  edit: (id: string): string => `#/products/${id}`,
};
function subscribe(update: () => void) {
  window.addEventListener('hashchange', update);
  return () => {
    window.removeEventListener('hashchange', update);
  };
}
export function useRoute(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash);
}
