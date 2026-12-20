import { PERMISSIONS } from '@shopflow/contracts';
import { describe, expect, it } from 'vitest';

import { permissionsIn } from '@/lib/access';

import { ROUTES } from './routes';
import { adminGroupsFor, findAdminScreen, spacesFor } from './screens';

const CENTER = '0198a000-0000-7000-8000-0000000000b1';
const DISTRICT = '0198a000-0000-7000-8000-0000000000b2';

describe('permissionsIn', () => {
  it('when grants are org-wide and per branch then a branch gets both, and only its own', () => {
    const user = {
      grants: [
        { roleKey: 'a', branchId: null, permissions: [PERMISSIONS.MENU_VIEW] },
        { roleKey: 'b', branchId: CENTER, permissions: [PERMISSIONS.CATALOG_MANAGE] },
        { roleKey: 'c', branchId: DISTRICT, permissions: [PERMISSIONS.TABLE_VIEW] },
      ],
    };

    expect([...permissionsIn(user, CENTER)].sort()).toEqual(
      [PERMISSIONS.CATALOG_MANAGE, PERMISSIONS.MENU_VIEW].sort(),
    );
  });
});

describe('screen table', () => {
  it('when no screen of a group is allowed then the group is dropped', () => {
    expect(adminGroupsFor(new Set([PERMISSIONS.TABLE_VIEW]))).toEqual([]);
  });

  it('when only POS is allowed then only the POS workspace is offered', () => {
    expect(spacesFor(new Set([PERMISSIONS.TABLE_VIEW])).map((space) => space.id)).toEqual(['pos']);
  });

  it('when catalog is allowed then the admin workspace starts on its first screen', () => {
    const admin = spacesFor(new Set([PERMISSIONS.CATALOG_MANAGE, PERMISSIONS.MENU_VIEW])).find(
      (space) => space.id === 'admin',
    );
    expect(admin?.href).toBe(ROUTES.products);
  });

  it('shows A10 only with catalog management permission', () => {
    expect(findAdminScreen(ROUTES.productTypes)?.screen).toMatchObject({
      id: 'A10',
      page: 'productTypes',
      permission: PERMISSIONS.CATALOG_MANAGE,
    });
    expect(adminGroupsFor(new Set([PERMISSIONS.CATALOG_MANAGE]))[0]?.screens).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'A10' })]),
    );
    expect(
      adminGroupsFor(new Set([PERMISSIONS.USER_MANAGE])).flatMap(({ screens }) => screens),
    ).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: 'A10' })]));
  });

  it('when menu.view is granted then A11 is available with its own frame', () => {
    expect(findAdminScreen(ROUTES.categories)?.screen).toMatchObject({
      id: 'A11',
      page: 'categories',
      permission: PERMISSIONS.MENU_VIEW,
    });
    expect(spacesFor(new Set([PERMISSIONS.MENU_VIEW]))).toMatchObject([
      { id: 'admin', href: ROUTES.products },
    ]);
  });

  it('opens the A14 modifier screen to menu.view and keeps the variant route separate', () => {
    expect(findAdminScreen(ROUTES.modifierGroups)?.screen).toMatchObject({
      id: 'A14-modifiers',
      page: 'modifierGroups',
      permission: PERMISSIONS.MENU_VIEW,
    });
    expect(findAdminScreen(ROUTES.optionGroups)?.screen).toMatchObject({
      id: 'A14-options',
      page: 'catalog',
      permission: PERMISSIONS.CATALOG_MANAGE,
    });
  });

  it('routes the A15 list and detail to the menu.view screen', () => {
    for (const route of [ROUTES.priceBooks, ROUTES.createPriceBook, ROUTES.priceBook(CENTER)]) {
      expect(findAdminScreen(route)?.screen).toMatchObject({
        id: 'A15',
        page: 'priceBooks',
        permission: PERMISSIONS.MENU_VIEW,
      });
    }
  });

  it('when a route is an edit form under a list then it belongs to the list screen', () => {
    expect(findAdminScreen(ROUTES.create)?.screen.href).toBe(ROUTES.products);
    expect(findAdminScreen(ROUTES.categories)?.screen.href).toBe(ROUTES.categories);
    expect(findAdminScreen('#/productsx')).toBeUndefined();
  });
});

it('lists P02b in settings for managers and allows its direct route to table readers', () => {
  const found = findAdminScreen(ROUTES.floorEditor);
  expect(found?.screen).toMatchObject({
    id: 'P02b',
    permission: PERMISSIONS.BRANCH_MANAGE,
    readPermission: PERMISSIONS.TABLE_VIEW,
  });
  expect(found?.group.title).toBe('nav.settings');
  expect(adminGroupsFor(new Set([PERMISSIONS.TABLE_VIEW]))).toEqual([]);
});
