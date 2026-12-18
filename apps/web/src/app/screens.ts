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
  icon: IconProps['name'];
  href: string;
  permission: PermissionKey;
  /** Extra routes that belong to this screen (for example the edit form of a list). */
  prefix?: string;
};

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
        permission: PERMISSIONS.CATALOG_MANAGE,
        prefix: `${ROUTES.products}/`,
      },
      {
        id: 'A11',
        label: 'nav.categories',
        icon: 'layers',
        href: ROUTES.categories,
        permission: PERMISSIONS.CATALOG_MANAGE,
      },
      {
        id: 'A14-options',
        label: 'nav.optionGroups',
        icon: 'sliders',
        href: ROUTES.optionGroups,
        permission: PERMISSIONS.CATALOG_MANAGE,
      },
      {
        id: 'A14-modifiers',
        label: 'nav.modifierGroups',
        icon: 'tag',
        href: ROUTES.modifierGroups,
        permission: PERMISSIONS.CATALOG_MANAGE,
      },
      {
        id: 'A15',
        label: 'nav.priceBooks',
        icon: 'price',
        href: ROUTES.priceBooks,
        permission: PERMISSIONS.CATALOG_MANAGE,
      },
    ],
  },
];

export type SpaceId = 'pos' | 'admin';

export type Space = { id: SpaceId; label: MessageKey; icon: IconProps['name']; href: string };

const POS_PERMISSION = PERMISSIONS.TABLE_VIEW;

/** Admin groups with only the screens these permissions open. Empty groups are dropped. */
export function adminGroupsFor(permissions: ReadonlySet<string>): AdminGroup[] {
  return ADMIN_GROUPS.map((group) => ({
    ...group,
    screens: group.screens.filter((screen) => permissions.has(screen.permission)),
  })).filter((group) => group.screens.length > 0);
}

/** The workspaces these permissions open, each with the screen it starts on. */
export function spacesFor(permissions: ReadonlySet<string>): Space[] {
  const spaces: Space[] = [];
  if (permissions.has(POS_PERMISSION)) {
    spaces.push({ id: 'pos', label: 'space.pos', icon: 'monitor', href: ROUTES.pos });
  }
  const firstAdmin = adminGroupsFor(permissions)[0]?.screens[0];
  if (firstAdmin) {
    spaces.push({ id: 'admin', label: 'space.admin', icon: 'grid', href: firstAdmin.href });
  }
  return spaces;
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
