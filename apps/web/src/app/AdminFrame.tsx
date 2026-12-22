import { PERMISSIONS, type AuthUser, type Branch } from '@shopflow/contracts';
import { type ReactNode } from 'react';
import { z } from 'zod';

import { AdminShell } from '@/features/admin-shell';
import { BranchesScreen } from '@/features/branches';
import { Catalog } from '@/features/catalog';
import { CategoriesScreen } from '@/features/categories';
import { FloorEditorScreen } from '@/features/floor-editor';
import { HealthBadge } from '@/features/health';
import { ModifierGroupsScreen } from '@/features/modifier-groups';
import { PaymentsScreen } from '@/features/payments';
import { PriceBooksScreen } from '@/features/price-books';
import { ProductTypesScreen } from '@/features/product-types';
import { ProductDetailScreen, ProductsScreen, type ProductFrame } from '@/features/products';
import { RolesScreen } from '@/features/roles';
import { StaffScreen } from '@/features/staff';
import { StationsScreen } from '@/features/stations';
import { TableQrScreen } from '@/features/table-qr';
import { ThemeToggle } from '@/features/theme';
import { t, tf } from '@/i18n';
import { holdsOrganizationWide, branchesForPermission } from '@/lib/access';

import { ROUTES } from './routes';
import { adminGroupsFor, type AdminGroup, type AdminScreen, spacesFor } from './screens';

type AdminFrameProps = {
  route: string;
  user: AuthUser;
  token: string;
  branches: readonly Branch[];
  branchId: string;
  permissions: ReadonlySet<string>;
  found: { group: AdminGroup; screen: AdminScreen };
  onBranchChange: (branchId: string) => void;
  onSignOut: () => void;
};

type Frame = ProductFrame;

/** The a00 shell with the navigation this user may see, around one page. */
function shellFor(props: AdminFrameProps): Frame {
  const { user, branchId, permissions, found } = props;
  const sections = adminGroupsFor(permissions).map((group) => ({
    title: t(group.title),
    items: group.screens.map((screen) => ({
      id: screen.id,
      label: t(screen.label),
      icon: screen.icon,
      href: screen.href,
    })),
  }));
  const canSell = spacesFor(permissions).some((space) => space.id === 'pos');
  return (actions, content, page) => (
    <AdminShell
      nav={{ sections, current: found.screen.id, posHref: canSell ? ROUTES.pos : undefined }}
      page={
        page ?? {
          title: t(found.screen.title ?? found.screen.label),
          crumb: tf('shell.crumb', {
            group: t(found.group.title),
            screen: t(found.screen.label),
          }),
        }
      }
      branch={{ list: props.branches, current: branchId, onChange: props.onBranchChange }}
      user={{
        name: user.displayName,
        onSignOut: props.onSignOut,
        onSwitchWorkspace: () => {
          window.location.assign(ROUTES.workspace);
        },
      }}
      tools={<ThemeToggle />}
      connection={<HealthBadge />}
      actions={actions}
    >
      {content}
    </AdminShell>
  );
}

/** An admin screen inside the shell; `screen.page` in app/screens.ts says which feature draws it. */
export function AdminFrame(props: AdminFrameProps): ReactNode {
  const page = props.found.screen.page;
  if (page === 'floorEditor') {
    return floorScreen(props);
  }
  if (page === 'stations') {
    return stationsScreen(props);
  }
  if (page === 'payments') {
    return paymentsScreen(props);
  }
  return page === 'tableQr' ? qrScreen(props) : adminScreen(props, page);
}

function adminScreen(
  props: AdminFrameProps,
  page: Exclude<AdminScreen['page'], 'floorEditor' | 'tableQr' | 'stations' | 'payments'>,
): ReactNode {
  const { user, token } = props;
  const frame = shellFor(props);
  const access = {
    token,
    userId: user.id,
    manage: props.permissions.has(PERMISSIONS.CATALOG_MANAGE),
  };
  switch (page) {
    case 'branches':
      return (
        <BranchesScreen
          token={token}
          userId={user.id}
          canLifecycle={holdsOrganizationWide(user, PERMISSIONS.BRANCH_MANAGE)}
          frame={frame}
        />
      );
    case 'staff':
      return <StaffScreen token={token} userId={user.id} frame={frame} />;
    case 'roles':
      return <RolesScreen token={token} userId={user.id} frame={frame} />;
    case 'productTypes':
      return <ProductTypesScreen token={token} userId={user.id} frame={frame} />;
    case 'categories':
      return <CategoriesScreen {...access} frame={frame} />;
    case 'modifierGroups':
      return <ModifierGroupsScreen {...access} frame={frame} />;
    case 'products':
      return productScreen(props, frame, access.manage);
    case 'priceBooks':
      return priceScreen(props, frame, access);
    case 'catalog':
      return frame(null, <Catalog {...access} />);
    default:
      return page satisfies never;
  }
}

function priceScreen(
  { route, branches, branchId, user }: AdminFrameProps,
  frame: Frame,
  access: { token: string; userId: string; manage: boolean },
): ReactNode {
  return (
    <PriceBooksScreen
      route={route}
      frame={frame}
      access={{
        ...access,
        branches,
        currentBranch: branchId,
        writeBranches: branchesForPermission(user, PERMISSIONS.CATALOG_MANAGE),
        viewBranches: branchesForPermission(user, PERMISSIONS.MENU_VIEW),
      }}
    />
  );
}

function productScreen(
  { route, token, user }: AdminFrameProps,
  frame: Frame,
  manage: boolean,
): ReactNode {
  const access = {
    token,
    userId: user.id,
    manage,
    scopeBranches: branchesForPermission(user, PERMISSIONS.CATALOG_MANAGE),
    viewBranches: branchesForPermission(user, PERMISSIONS.MENU_VIEW),
  };
  if (route === ROUTES.products) {
    return <ProductsScreen access={access} frame={frame} />;
  }
  if (route === ROUTES.create) {
    return manage ? (
      <ProductDetailScreen key={route} access={access} frame={frame} />
    ) : (
      frame(null, <p>{t('denied')}</p>)
    );
  }
  const id = z
    .string()
    .uuid()
    .safeParse(route.slice(ROUTES.edit('').length));
  return id.success ? (
    <ProductDetailScreen key={route} id={id.data} access={access} frame={frame} />
  ) : (
    frame(null, <p>{t('products.notFound')}</p>)
  );
}

function floorScreen(props: AdminFrameProps): ReactNode {
  return (
    <FloorEditorScreen
      branchId={props.branchId}
      token={props.token}
      userId={props.user.id}
      manage={props.permissions.has(PERMISSIONS.BRANCH_MANAGE)}
      navigation={{ changeBranch: props.onBranchChange, signOut: props.onSignOut }}
      frame={(actions, content, navigation) =>
        shellFor({
          ...props,
          onBranchChange: navigation?.changeBranch ?? props.onBranchChange,
          onSignOut: navigation?.signOut ?? props.onSignOut,
        })(actions, content)
      }
    />
  );
}

function qrScreen(props: AdminFrameProps): ReactNode {
  const branch = props.branches.find((item) => item.id === props.branchId);
  return (
    <TableQrScreen
      caller={{ token: props.token, userId: props.user.id, branchId: props.branchId }}
      branchName={branch?.name ?? ''}
      frame={shellFor(props)}
    />
  );
}

function stationsScreen(props: AdminFrameProps): ReactNode {
  return (
    <StationsScreen
      key={props.branchId}
      caller={{ token: props.token, userId: props.user.id, branchId: props.branchId }}
      manage={props.permissions.has(PERMISSIONS.BRANCH_MANAGE)}
      initialTab={props.route === ROUTES.stationPrinters ? 'printers' : 'stations'}
      frame={shellFor(props)}
    />
  );
}

/** Only an organization-wide config manager edits payments; a branch manager is told why not. */
function paymentsScreen(props: AdminFrameProps): ReactNode {
  const manage = holdsOrganizationWide(props.user, PERMISSIONS.CONFIG_MANAGE);
  const branchManager = props.permissions.has(PERMISSIONS.CONFIG_MANAGE);
  let readOnly: 'payments.readOnly' | 'payments.readOnly.branch' | undefined;
  if (!manage) {
    readOnly = branchManager ? 'payments.readOnly.branch' : 'payments.readOnly';
  }
  return (
    <PaymentsScreen
      caller={{ token: props.token, userId: props.user.id }}
      manage={manage}
      readOnly={readOnly}
      initialTab={props.route === ROUTES.paymentAccounts ? 'accounts' : 'methods'}
      branches={props.branches.map(({ id, name }) => ({ id, name }))}
      branchId={props.branchId}
      frame={shellFor(props)}
    />
  );
}
