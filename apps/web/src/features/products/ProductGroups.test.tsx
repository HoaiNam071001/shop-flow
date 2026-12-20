import type { ModifierGroup, OptionGroup, Product } from '@shopflow/contracts';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';
import { productPath } from '@/lib/catalog-api';

import { mountProducts, product, requestBody, typeRecord } from './products-test-support';

const size: OptionGroup = {
  id: '0198a000-0000-7000-8000-0000000000a1',
  name: 'Kích cỡ',
  key: 'size',
  sort: 0,
  values: [
    {
      id: '0198a000-0000-7000-8000-0000000000a2',
      key: 'medium',
      label: 'Vừa',
      sort: 0,
      deprecated: false,
    },
    {
      id: '0198a000-0000-7000-8000-0000000000a3',
      key: 'large',
      label: 'Lớn',
      sort: 1,
      deprecated: false,
    },
  ],
};
const medium = size.values[0]?.id ?? '';
const toppings: ModifierGroup = {
  id: '0198a000-0000-7000-8000-0000000000b1',
  name: 'Topping',
  minSelect: 0,
  maxSelect: 2,
  sort: 0,
  isActive: true,
  modifiers: [],
};
const extras: ModifierGroup = {
  ...toppings,
  id: '0198a000-0000-7000-8000-0000000000b2',
  name: 'Món thêm',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it('links options and retries modifier order without rewriting the saved options', async () => {
  const original = { ...product, modifierGroupIds: [toppings.id, extras.id] };
  const variants = original.variants.map((row) => ({
    ...row,
    optionValues: { [size.id]: medium },
  }));
  const withOptions = { ...original, variants, optionGroupIds: [size.id] };
  const writes = vi.fn();
  let modifierAttempts = 0;
  mountProducts({
    route: ROUTES.edit(product.id),
    types: [{ ...typeRecord, behaviors: { has_options: true } }],
    optionGroups: [size],
    modifiers: [toppings, extras],
    handler: (url, init) => {
      const path = productPath(product.id);
      if (init.method === 'PUT') {
        writes(url.pathname, requestBody(init));
      }
      if (url.pathname === `${path}/options`) {
        return Response.json(withOptions);
      }
      if (url.pathname === `${path}/modifier-groups`) {
        modifierAttempts += 1;
        if (modifierAttempts === 1) {
          return new Response(null, { status: 500 });
        }
        return Response.json({ ...withOptions, modifierGroupIds: [extras.id, toppings.id] });
      }
      return url.pathname === path ? Response.json(original) : undefined;
    },
  });
  const user = userEvent.setup();
  await user.click(await screen.findByRole('tab', { name: t('products.options') }));
  await user.click(await screen.findByRole('button', { name: t('products.addOption') }));
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: t('products.addGroup') }),
  );
  expect(screen.getByRole('link', { name: size.name })).toHaveAttribute(
    'href',
    ROUTES.optionGroups,
  );
  await user.click(screen.getByRole('button', { name: 'Đưa Topping xuống' }));
  await user.click(screen.getByRole('tab', { name: t('products.variantPrice') }));
  await user.click(screen.getByRole('button', { name: 'Sửa biến thể TEA-1' }));
  const variant = within(screen.getByRole('dialog'));
  await user.click(variant.getByRole('combobox', { name: /Kích cỡ/ }));
  await user.click(screen.getByRole('option', { name: 'Vừa' }));
  await user.click(variant.getByRole('button', { name: t('products.apply') }));
  await user.click(screen.getByRole('button', { name: t('save') }));
  expect(await screen.findByText(t('products.partialSave'))).toBeVisible();
  await user.click(screen.getByRole('button', { name: t('save') }));
  expect(await screen.findByText(t('products.saved'))).toBeVisible();
  expect(writes.mock.calls).toEqual([
    [
      `${productPath(product.id)}/options`,
      {
        optionGroupIds: [size.id],
        variants: [{ id: product.id, optionValues: { [size.id]: medium } }],
      },
    ],
    [`${productPath(product.id)}/modifier-groups`, { modifierGroupIds: [extras.id, toppings.id] }],
    [`${productPath(product.id)}/modifier-groups`, { modifierGroupIds: [extras.id, toppings.id] }],
  ]);
});

it('rejects a duplicate SKU, barcode and option combination before a variant is applied', async () => {
  const existing: Product = {
    ...product,
    optionGroupIds: [size.id],
    variants: product.variants.map((row) => ({
      ...row,
      barcode: 'EAN-123',
      optionValues: { [size.id]: medium },
    })),
  };
  mountProducts({
    route: ROUTES.edit(product.id),
    types: [{ ...typeRecord, behaviors: { has_options: true } }],
    optionGroups: [size],
    handler: (url) =>
      url.pathname === productPath(product.id) ? Response.json(existing) : undefined,
  });
  const user = userEvent.setup();
  await user.click(await screen.findByRole('tab', { name: t('products.variantPrice') }));
  await user.click(screen.getByRole('button', { name: t('products.addVariant') }));
  const dialog = within(screen.getByRole('dialog'));
  await user.type(dialog.getByRole('textbox', { name: t('sku') }), 'tea-1');
  await user.type(dialog.getByRole('textbox', { name: t('products.barcode') }), 'EAN-123');
  await user.type(dialog.getByRole('spinbutton', { name: t('products.price') }), '20000');
  await user.click(dialog.getByRole('combobox', { name: /Kích cỡ/ }));
  await user.click(screen.getByRole('option', { name: 'Vừa' }));
  await user.click(dialog.getByRole('button', { name: t('products.apply') }));
  expect(await dialog.findByText(t('products.duplicateSku'))).toBeVisible();
  expect(dialog.getByText(t('products.duplicateBarcode'))).toBeVisible();
  expect(dialog.getByText(t('products.duplicateCombination'))).toBeVisible();
});
