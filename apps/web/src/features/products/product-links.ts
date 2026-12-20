import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

export const productLinks = {
  types: { href: ROUTES.productTypes, label: t('products.manageTypes') },
  attributes: { href: ROUTES.productTypes, label: t('products.manageAttributes') },
  categories: { href: ROUTES.categories, label: t('products.manageCategories') },
  branches: { href: ROUTES.branches, label: t('products.manageBranches') },
  options: { href: ROUTES.optionGroups, label: t('products.manageOptions') },
  modifiers: { href: ROUTES.modifierGroups, label: t('products.manageModifiers') },
  prices: { href: ROUTES.priceBooks, label: t('products.managePrices') },
};
