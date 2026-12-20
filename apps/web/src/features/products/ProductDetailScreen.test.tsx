import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';
import { PRODUCTS_PATH, productPath } from '@/lib/catalog-api';

import { definition } from './definition.fixture';
import {
  errorResponse,
  mountProducts,
  product,
  requestBody,
  typeRecord,
} from './products-test-support';

const editRoute = ROUTES.edit(product.id);
const panels = [
  'products.general',
  'products.attribute',
  'products.variantPrice',
  'products.scope',
] as const;

afterEach(() => {
  vi.unstubAllGlobals();
});

it('shows the required panels, uses arrow keys, and shows options only for an enabled type', async () => {
  const user = userEvent.setup();
  const normal = mountProducts({ route: editRoute });
  const first = await screen.findByRole('tab', { name: t(panels[0]) });
  for (const panel of panels) {
    expect(screen.getByRole('tab', { name: t(panel) })).toBeVisible();
  }
  expect(screen.queryByRole('tab', { name: t('products.options') })).toBeNull();
  await user.click(first);
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: t(panels[1]) })).toHaveAttribute('aria-selected', 'true');
  normal.unmount();
  mountProducts({ route: editRoute, types: [{ ...typeRecord, behaviors: { has_options: true } }] });
  await user.click(await screen.findByRole('tab', { name: t('products.options') }));
  expect(screen.getByText(t('products.noOptions'))).toBeVisible();
  expect(screen.getByText(t('products.noModifiers'))).toBeVisible();
});

it('validates the selected type attributes and blocks saving an empty sale scope', async () => {
  const write = vi.fn();
  mountProducts({
    route: editRoute,
    types: [
      { ...typeRecord, attributes: [definition('note', { label: 'Ghi chú', required: true })] },
    ],
    handler: (_url, init) => {
      if (init.method === 'PATCH') {
        write();
      }
      return undefined;
    },
  });
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: t('save') }));
  expect(await screen.findByText(t('catalog.invalid'))).toBeVisible();
  await user.type(screen.getByRole('textbox', { name: /Ghi chú/ }), 'Trà lạnh');
  await user.click(screen.getByRole('tab', { name: t('products.scope') }));
  await user.click(screen.getByRole('radio', { name: /Chỉ một số/ }));
  await user.click(screen.getByRole('button', { name: t('save') }));
  expect(screen.getByRole('tab', { name: t('products.scope') })).toHaveAttribute(
    'aria-description',
    t('products.tabError'),
  );
  expect(screen.getByText(t('products.scopeNeedOnly'))).toBeVisible();
  expect(write).not.toHaveBeenCalled();
});

it('asks before discarding edits from the toolbar or breadcrumb', async () => {
  mountProducts({ route: editRoute });
  const user = userEvent.setup();
  await user.type(await screen.findByRole('textbox', { name: t('products.name') }), ' mới');
  expect(screen.getByText(t('products.dirty'))).toBeVisible();
  await user.click(screen.getByRole('link', { name: t('products') }));
  const prompt = await screen.findByRole('alertdialog', { name: t('products.leave') });
  expect(prompt).toHaveAccessibleDescription(t('products.leaveText'));
  await user.click(within(prompt).getByRole('button', { name: t('products.stay') }));
  expect(window.location.hash).toBe(editRoute);
  await user.click(screen.getByRole('button', { name: t('products.cancel') }));
  await user.click(
    within(screen.getByRole('alertdialog')).getByRole('button', { name: t('products.discard') }),
  );
  expect(window.location.hash).toBe(ROUTES.products);
});

it('shows a duplicate from the create API and keeps the editable SKU', async () => {
  const create = vi.fn();
  mountProducts({
    route: ROUTES.create,
    handler: (url, init) => {
      if (url.pathname === PRODUCTS_PATH && init.method === 'POST') {
        create(requestBody(init));
        return errorResponse(409, 'CONFLICT');
      }
      return undefined;
    },
  });
  const user = userEvent.setup();
  await user.type(await screen.findByRole('textbox', { name: t('products.name') }), 'Trà sen');
  await user.type(screen.getByRole('textbox', { name: t('products.mainSku') }), 'TEA-1');
  await user.clear(screen.getByRole('textbox', { name: t('products.vat') }));
  await user.type(screen.getByRole('textbox', { name: t('products.vat') }), '8,25');
  await user.click(screen.getByRole('tab', { name: t('products.variantPrice') }));
  await user.click(screen.getByRole('button', { name: 'Sửa biến thể TEA-1' }));
  const dialog = within(screen.getByRole('dialog'));
  await user.type(dialog.getByRole('spinbutton', { name: t('products.price') }), '15000');
  await user.click(dialog.getByRole('button', { name: t('products.apply') }));
  await user.click(screen.getByRole('button', { name: t('save') }));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('products.duplicateVariant'));
  expect(screen.getByRole('textbox', { name: t('products.mainSku') })).toHaveAccessibleDescription(
    t('products.duplicateVariant'),
  );
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      taxRateBps: 825,
      scope: { mode: 'all', branchIds: [] },
      variants: [expect.objectContaining({ sku: 'TEA-1', basePrice: 15000 })],
    }),
  );
});

it('prevents duplicate submissions and keeps edits after a write failure', async () => {
  let resolve: ((response: Response) => void) | undefined;
  const pending = new Promise<Response>((done) => {
    resolve = done;
  });
  const write = vi.fn(() => pending);
  mountProducts({
    route: editRoute,
    handler: (url, init) =>
      url.pathname === productPath(product.id) && init.method === 'PATCH' ? write() : undefined,
  });
  const user = userEvent.setup();
  const name = await screen.findByRole('textbox', { name: t('products.name') });
  await user.type(name, ' xanh');
  await user.dblClick(screen.getByRole('button', { name: t('save') }));
  await waitFor(() => {
    expect(write).toHaveBeenCalledTimes(1);
  });
  expect(screen.getByRole('button', { name: t('save') })).toBeDisabled();
  resolve?.(new Response(null, { status: 500 }));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('saveFailed'));
  expect(name).toHaveValue('Trà đào xanh');
  expect(screen.getByRole('button', { name: t('save') })).toBeEnabled();
});

it('updates an existing variant and requires an active variant before publishing', async () => {
  const write = vi.fn();
  mountProducts({
    route: editRoute,
    handler: (url, init) => {
      if (init.method === 'PATCH') {
        write(url.pathname, requestBody(init));
        if (url.pathname.endsWith(`/variants/${product.id}`)) {
          return Response.json({ ...product.variants[0], basePrice: 18000, isActive: false });
        }
      }
      return undefined;
    },
  });
  const user = userEvent.setup();
  await user.click(await screen.findByRole('tab', { name: t('products.variantPrice') }));
  expect(screen.getByRole('button', { name: t('products.addVariant') })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Sửa biến thể TEA-1' }));
  const dialog = within(screen.getByRole('dialog'));
  const sku = dialog.getByRole('textbox', { name: t('sku') });
  expect(sku).toHaveAttribute('readonly');
  const price = dialog.getByRole('spinbutton', { name: t('products.price') });
  await user.clear(price);
  await user.type(price, '18000');
  await user.click(dialog.getByRole('checkbox', { name: t('products.variantActive') }));
  await user.click(dialog.getByRole('button', { name: t('products.apply') }));
  await user.click(screen.getByRole('tab', { name: t('products.general') }));
  await user.click(screen.getByRole('combobox', { name: /Trạng thái/ }));
  await user.click(screen.getByRole('option', { name: 'Đang bán' }));
  await user.click(screen.getByRole('button', { name: t('save') }));
  expect(await screen.findByText(t('products.activeVariantRequired'))).toBeVisible();
  expect(write).not.toHaveBeenCalled();
  await user.click(screen.getByRole('combobox', { name: /Trạng thái/ }));
  await user.click(screen.getByRole('option', { name: 'Nháp' }));
  await user.click(screen.getByRole('button', { name: t('save') }));
  await waitFor(() => {
    expect(write).toHaveBeenCalledWith(`${productPath(product.id)}/variants/${product.id}`, {
      basePrice: 18000,
      isActive: false,
      barcode: null,
    });
  });
});
