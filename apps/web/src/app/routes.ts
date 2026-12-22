import { useSyncExternalStore } from 'react';

export const ROUTES = {
  home: '#/',
  workspace: '#/workspace',
  ui: '#/ui',
  pos: '#/pos',
  serve: '#/pos/serve',
  order: (id: string): string => `#/pos/orders/${id}`,
  productTypes: '#/product-types',
  categories: '#/categories',
  optionGroups: '#/option-groups',
  modifierGroups: '#/modifier-groups',
  priceBooks: '#/price-books',
  priceBook: (id: string): string => `#/price-books/${id}`,
  createPriceBook: '#/price-books/new',
  branches: '#/branches',
  floorEditor: '#/floor-editor',
  tableQr: '#/table-qr',
  stations: '#/stations',
  stationPrinters: '#/stations/printers',
  payments: '#/payments',
  paymentAccounts: '#/payments/accounts',
  tableOrder: (token: string): string => `#/t/${token}`,
  staff: '#/staff',
  roles: '#/roles',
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
  // An empty hash is the home page.
  return useSyncExternalStore(subscribe, () => window.location.hash || ROUTES.home);
}

/** Moves to another screen without adding a history entry (used for redirects). */
export function replaceRoute(route: string): void {
  window.location.replace(route);
}
