import { PERMISSIONS, type PermissionKey } from '@shopflow/contracts';
import type { IconProps } from '@shopflow/ui';

import type { MessageKey } from '@/i18n';

import { ROUTES } from './routes';

/**
 * Which screens exist and which permission opens each one. Navigation, the workspace picker and
 * the access check all read this table: a new screen is a new row, not a new `if`.
 * Only screens that are built are listed; the rest of docs/12-screens.md joins as it is built.
 */
export type AdminScreen = {
  id: string;
  label: MessageKey;
  title?: MessageKey;
  icon: IconProps['name'];
  href: string;
  permission: PermissionKey;
  readPermission?: PermissionKey;
  /** Extra routes that belong to this screen (for example the edit form of a list). */
  prefix?: string;
  /** Which feature draws the screen. */
  page: AdminPage;
};

export type AdminPage =
  | 'catalog'
  | 'products'
  | 'branches'
  | 'staff'
  | 'roles'
  | 'productTypes'
  | 'categories'
  | 'modifierGroups'
  | 'priceBooks'
  | 'floorEditor'
  | 'tableQr'
  | 'stations'
  | 'payments';

export type AdminGroup = { title: MessageKey; screens: readonly AdminScreen[] };

export const ADMIN_GROUPS: readonly AdminGroup[] = [
  {
    title: 'nav.catalog',
    screens: [
      {
        id: 'A12',
        label: 'nav.products',
        icon: 'box',
        href: ROUTES.products,
        permission: PERMISSIONS.MENU_VIEW,
        page: 'products',
        prefix: `${ROUTES.products}/`,
      },
      {
        id: 'A11',
        label: 'nav.categories',
        icon: 'layers',
        href: ROUTES.categories,
        permission: PERMISSIONS.MENU_VIEW,
        page: 'categories',
      },
      {
        id: 'A10',
        label: 'nav.productTypes',
        title: 'productTypes.title',
        icon: 'sliders',
        href: ROUTES.productTypes,
        permission: PERMISSIONS.CATALOG_MANAGE,
        page: 'productTypes',
      },
      {
        id: 'A14-options',
        label: 'nav.optionGroups',
        icon: 'sliders',
        href: ROUTES.optionGroups,
        permission: PERMISSIONS.CATALOG_MANAGE,
        page: 'catalog',
      },
      {
        id: 'A14-modifiers',
        label: 'nav.modifierGroups',
        title: 'modifierGroups.title',
        icon: 'tag',
        href: ROUTES.modifierGroups,
        permission: PERMISSIONS.MENU_VIEW,
        page: 'modifierGroups',
      },
      {
        id: 'A15',
        label: 'nav.priceBooks',
        icon: 'price',
        href: ROUTES.priceBooks,
        permission: PERMISSIONS.MENU_VIEW,
        page: 'priceBooks',
        prefix: ROUTES.priceBook(''),
      },
    ],
  },
  {
    title: 'nav.people',
    screens: [
      {
        id: 'A40',
        label: 'nav.staff',
        icon: 'users',
        href: ROUTES.staff,
        permission: PERMISSIONS.USER_MANAGE,
        page: 'staff',
      },
      {
        id: 'A41',
        label: 'nav.roles',
        icon: 'user',
        href: ROUTES.roles,
        permission: PERMISSIONS.ROLE_MANAGE,
        page: 'roles',
      },
    ],
  },
  {
    title: 'nav.settings',
    screens: [
      {
        id: 'A50',
        label: 'nav.branches',
        icon: 'store',
        href: ROUTES.branches,
        permission: PERMISSIONS.BRANCH_MANAGE,
        page: 'branches',
      },
      {
        id: 'P02b',
        label: 'floor.nav',
        title: 'floor.title',
        icon: 'grid',
        href: ROUTES.floorEditor,
        permission: PERMISSIONS.BRANCH_MANAGE,
        readPermission: PERMISSIONS.TABLE_VIEW,
        page: 'floorEditor',
      },
      {
        id: 'A51',
        label: 'qr.nav',
        title: 'qr.title.page',
        icon: 'grid',
        href: ROUTES.tableQr,
        permission: PERMISSIONS.BRANCH_MANAGE,
        page: 'tableQr',
      },
      {
        id: 'A52',
        label: 'stations.nav',
        title: 'stations.title',
        icon: 'kitchen',
        href: ROUTES.stations,
        permission: PERMISSIONS.BRANCH_MANAGE,
        readPermission: PERMISSIONS.MENU_VIEW,
        page: 'stations',
        prefix: ROUTES.stationPrinters,
      },
      {
        id: 'A53',
        label: 'payments.nav',
        title: 'payments.title',
        icon: 'price',
        href: ROUTES.payments,
        permission: PERMISSIONS.CONFIG_MANAGE,
        readPermission: PERMISSIONS.PAYMENT_TAKE,
        page: 'payments',
        prefix: ROUTES.paymentAccounts,
      },
    ],
  },
];

/** Name of each permission a screen in this table can require, for the C05 403 page. */
export const PERMISSION_LABELS: Partial<Record<PermissionKey, MessageKey>> = {
  [PERMISSIONS.CATALOG_MANAGE]: 'permission.catalog.manage',
  [PERMISSIONS.MENU_VIEW]: 'categories.permission',
  [PERMISSIONS.TABLE_VIEW]: 'permission.table.view',
  [PERMISSIONS.BRANCH_MANAGE]: 'permission.branch.manage',
  [PERMISSIONS.USER_MANAGE]: 'permission.user.manage',
  [PERMISSIONS.ROLE_MANAGE]: 'permission.role.manage',
  [PERMISSIONS.CONFIG_MANAGE]: 'permission.config.manage',
  [PERMISSIONS.PAYMENT_TAKE]: 'permission.payment.take',
};

/** Admin groups with only the screens these permissions open. Empty groups are dropped. */
export function adminGroupsFor(permissions: ReadonlySet<string>): AdminGroup[] {
  return ADMIN_GROUPS.map((group) => ({
    ...group,
    screens: group.screens.filter((screen) => permissions.has(screen.permission)),
  })).filter((group) => group.screens.length > 0);
}

export type Space = { id: string; label: MessageKey; icon: IconProps['name']; href: string };

type SpaceDefinition = Omit<Space, 'href'> & {
  /** Where the workspace starts for these permissions, or undefined when it is closed to them. */
  start: (permissions: ReadonlySet<string>) => string | undefined;
};

const POS_PERMISSION = PERMISSIONS.TABLE_VIEW;

/** The workspaces of C02, in display order. KDS joins when its screens are built. */
const SPACES: readonly SpaceDefinition[] = [
  {
    id: 'pos',
    label: 'space.pos',
    icon: 'monitor',
    start: (permissions) => (permissions.has(POS_PERMISSION) ? ROUTES.pos : undefined),
  },
  {
    id: 'admin',
    label: 'space.admin',
    icon: 'grid',
    start: (permissions) => adminGroupsFor(permissions)[0]?.screens[0]?.href,
  },
];

/** The workspaces these permissions open, each with the screen it starts on. */
export function spacesFor(permissions: ReadonlySet<string>): Space[] {
  return SPACES.flatMap(({ start, ...space }) => {
    const href = start(permissions);
    return href === undefined ? [] : [{ ...space, href }];
  });
}

export function isPosRoute(route: string): boolean {
  return route === ROUTES.pos || route === ROUTES.serve || route.startsWith(ROUTES.order(''));
}

export function posPermission(): PermissionKey {
  return POS_PERMISSION;
}

/** The admin screen a route belongs to, with its group, or undefined for an unknown route. */
export function findAdminScreen(
  route: string,
): { group: AdminGroup; screen: AdminScreen } | undefined {
  for (const group of ADMIN_GROUPS) {
    const screen = group.screens.find(
      (item) => item.href === route || (item.prefix !== undefined && route.startsWith(item.prefix)),
    );
    if (screen) {
      return { group, screen };
    }
  }
  return undefined;
}
