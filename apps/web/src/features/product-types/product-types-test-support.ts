import type { AttributeDataType, AttributeDefinition, ProductType } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, type queries } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createElement, Fragment, type ReactNode } from 'react';
import { vi } from 'vitest';

import { t } from '@/i18n';
import { PRODUCT_TYPES_PATH } from '@/lib/catalog-api';

import { ProductTypesScreen } from './ProductTypesScreen';

export const EXISTING_ID = '0198b000-0000-7000-8000-000000000110';
export const SECOND_TYPE_ID = '0198b000-0000-7000-8000-000000000111';
export const FIRST_ATTRIBUTE_ID = '0198b000-0000-7000-8000-000000000112';
export const SECOND_ATTRIBUTE_ID = '0198b000-0000-7000-8000-000000000113';

export const TYPE: ProductType = {
  id: EXISTING_ID,
  key: 'drink',
  name: 'Đồ uống',
  isActive: true,
  behaviors: { has_recipe: true, has_options: true, reserved_flag: false },
  attributes: [],
};

export const ATTRIBUTE: AttributeDefinition = {
  id: FIRST_ATTRIBUTE_ID,
  key: 'temperature',
  label: 'Nhiệt độ',
  dataType: 'enum',
  options: [{ label: 'Nóng', value: 'hot' }],
  required: true,
  filterable: true,
  deprecated: false,
  sort: 0,
};

export const MULTISELECT_ATTRIBUTE: AttributeDefinition = {
  ...ATTRIBUTE,
  dataType: 'multiselect',
};

export async function selectAttributeType(
  card: ReturnType<typeof within<typeof queries>>,
  dataType: AttributeDataType,
): Promise<void> {
  await userEvent.click(
    card.getByRole('combobox', { name: new RegExp(t('productTypes.dataType')) }),
  );
  await userEvent.click(screen.getByRole('option', { name: t(`productTypes.${dataType}`) }));
}

type Respond = (url: URL, init: RequestInit) => Response;
type Request = [url: string, init: RequestInit];

export const page = (items: ProductType[] = [], nextCursor: string | null = null): Response =>
  Response.json({ items, nextCursor });

export const conflict = (): Response =>
  Response.json({ error: { code: 'CONFLICT', message: 'Duplicate key' } }, { status: 409 });

export function mount(
  respond: Respond,
): ReturnType<typeof vi.fn<(url: string, init: RequestInit) => Response>> {
  const request = vi.fn((url: string, init: RequestInit) => respond(new URL(url), init));
  vi.stubGlobal('fetch', request);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const frame = (actions: ReactNode, content: ReactNode): ReactNode =>
    createElement(Fragment, null, createElement('header', null, actions), content);
  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(ProductTypesScreen, { token: 'token', userId: 'u1', frame }),
    ),
  );
  return request;
}

export function writes(calls: Request[]): { path: string; method?: string; body: unknown }[] {
  return calls
    .filter(([, init]) => init.method !== 'GET')
    .map(([url, init]) => {
      const text = typeof init.body === 'string' ? init.body : 'null';
      const body: unknown = JSON.parse(text);
      return {
        method: init.method,
        path: new URL(url).pathname.slice(PRODUCT_TYPES_PATH.length),
        body,
      };
    });
}

export async function openType(
  name = TYPE.name,
): Promise<ReturnType<typeof within<typeof queries>>> {
  await userEvent.click(await screen.findByRole('button', { name }));
  return within(screen.getByRole('dialog'));
}

export async function fillNewType(): Promise<ReturnType<typeof within<typeof queries>>> {
  await screen.findByText(t('productTypes.empty'));
  const dialog = await openType(t('productTypes.add'));
  await userEvent.type(dialog.getByLabelText(t('productTypes.name')), 'Đồ uống');
  await userEvent.type(dialog.getByLabelText(t('productTypes.key')), 'drink');
  return dialog;
}

export async function addDraft(
  label: string,
  key: string,
): Promise<ReturnType<typeof within<typeof queries>>> {
  await userEvent.click(screen.getByRole('button', { name: t('productTypes.addAttribute') }));
  const card = screen.getByRole('region', { name: t('productTypes.newAttribute') });
  const fields = within(card);
  await userEvent.type(fields.getByLabelText(t('productTypes.attributeName')), label);
  await userEvent.type(fields.getByLabelText(t('productTypes.attributeKey')), key);
  return fields;
}
