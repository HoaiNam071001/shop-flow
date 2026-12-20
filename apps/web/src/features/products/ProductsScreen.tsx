import { Alert, Button, Icon } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { ProductFilters } from './ProductFilters';
import { ProductListDialogs } from './ProductListDialogs';
import { ProductListResults } from './ProductListResults';
import type { ProductAccess, ProductFrame } from './product-access';
import buttonStyles from './product-buttons.module.css';
import { statusError } from './product-errors';
import styles from './products.module.css';
import { useProductListScreen } from './use-product-list-screen';

type Props = { access: ProductAccess; frame: ProductFrame };

export function ProductsScreen({ access, frame }: Props): ReactNode {
  const state = useProductListScreen(access);
  const { filters, lookups, list, action, change } = state;
  const branches = lookups.branches.data ?? [];
  const count = list.data?.pages.reduce((sum, page) => sum + page.items.length, 0);
  const create = access.manage ? (
    <Button
      size="sm"
      className={buttonStyles.button}
      variant="primary"
      icon={<Icon name="plus" />}
      onClick={() => {
        window.location.hash = ROUTES.create;
      }}
    >
      {t('products.add')}
    </Button>
  ) : null;
  return frame(
    create,
    <div className={styles.page}>
      <ProductFilters
        state={filters}
        definitions={lookups.types.data ?? []}
        categories={lookups.categories.data ?? []}
        branches={branches.filter(({ id }) => access.viewBranches?.includes(id) ?? true)}
        count={count}
      />
      {change.isError && !action ? <Alert tone="danger">{statusError(change.error)}</Alert> : null}
      <ProductListResults state={state} access={access} />
      <ProductListDialogs state={state} access={access} branches={branches} />
    </div>,
  );
}
