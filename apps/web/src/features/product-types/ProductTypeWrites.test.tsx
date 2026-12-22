import { screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { t, tf } from '@/i18n';

import {
  addDraft,
  ATTRIBUTE,
  conflict,
  fillNewType,
  mount,
  MULTISELECT_ATTRIBUTE,
  openType,
  page,
  SECOND_ATTRIBUTE_ID,
  selectAttributeType,
  TYPE,
  writes,
} from './product-types-test-support';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('A10 lưu loại mặt hàng và thuộc tính', () => {
  it.each([ATTRIBUTE, MULTISELECT_ATTRIBUTE])(
    'tạo thuộc tính $dataType với lựa chọn và bản xem trước',
    async (attribute) => {
      const request = mount((url, init) => {
        if (init.method === 'POST') {
          return Response.json(url.pathname.endsWith('/attributes') ? attribute : TYPE);
        }
        return page();
      });
      const dialog = await fillNewType();
      await userEvent.click(dialog.getByRole('switch', { name: t('productTypes.recipe') }));
      const card = await addDraft(attribute.label, attribute.key);
      await selectAttributeType(card, attribute.dataType);
      await userEvent.click(card.getByRole('button', { name: t('productTypes.addOption') }));
      await userEvent.type(card.getByLabelText(t('productTypes.optionName')), 'Nóng');
      await userEvent.type(card.getByLabelText(t('productTypes.optionKey')), 'hot');
      await userEvent.click(card.getByRole('checkbox', { name: t('productTypes.required') }));
      await userEvent.click(card.getByRole('checkbox', { name: t('productTypes.filterable') }));
      const preview = dialog.getByRole('region', { name: t('productTypes.preview') });
      if (attribute.dataType === 'multiselect') {
        const checkbox = within(preview).getByRole('checkbox', { name: 'Nóng' });
        await userEvent.click(checkbox);
      } else {
        await userEvent.click(within(preview).getByRole('combobox', { name: /Nhiệt độ \*/ }));
        await userEvent.click(screen.getByRole('option', { name: 'Nóng' }));
      }
      expect(
        within(preview).queryByRole('checkbox', { name: 'Nóng', checked: true }) !== null,
      ).toBe(attribute.dataType === 'multiselect');
      await userEvent.click(dialog.getByRole('button', { name: t('productTypes.save') }));
      expect(await screen.findByText(t('productTypes.created'))).toBeVisible();
      expect(writes(request.mock.calls)).toEqual([
        {
          path: '',
          method: 'POST',
          body: {
            name: TYPE.name,
            key: TYPE.key,
            behaviors: {
              needs_prep: false,
              has_recipe: true,
              track_lot: false,
              track_serial: false,
            },
            attributes: [],
          },
        },
        {
          path: `/${TYPE.id}/attributes`,
          method: 'POST',
          body: {
            key: attribute.key,
            label: attribute.label,
            dataType: attribute.dataType,
            options: attribute.options,
            required: true,
            filterable: true,
          },
        },
      ]);
    },
  );

  it.each(['text', 'image'] as const)('tắt cờ lọc khi đổi sang kiểu %s', async (dataType) => {
    const attribute = {
      ...ATTRIBUTE,
      dataType,
      required: false,
      options: undefined,
      filterable: false,
    };
    const request = mount((url, init) => {
      if (init.method === 'POST') {
        return Response.json(url.pathname.endsWith('/attributes') ? attribute : TYPE);
      }
      return page();
    });
    const dialog = await fillNewType();
    const card = await addDraft(attribute.label, attribute.key);
    const filter = card.getByRole('checkbox', { name: t('productTypes.filterable') });
    await userEvent.click(filter);
    await selectAttributeType(card, dataType);
    expect(filter).toBeDisabled();
    expect(filter).not.toBeChecked();
    const preview = within(dialog.getByRole('region', { name: t('productTypes.preview') }));
    const field = preview.getByRole('textbox', { name: attribute.label });
    const image = '/demo/item.webp';
    expect(field.tagName).toBe(dataType === 'text' ? 'TEXTAREA' : 'INPUT');
    await userEvent.type(field, image);
    expect(preview.queryAllByRole('img').map((element) => element.getAttribute('src'))).toEqual(
      dataType === 'image' ? [image] : [],
    );
    await userEvent.click(dialog.getByRole('button', { name: t('productTypes.save') }));
    expect(await screen.findByText(t('productTypes.created'))).toBeVisible();
    expect(writes(request.mock.calls)[1]?.body).toEqual({
      key: attribute.key,
      label: attribute.label,
      dataType,
      filterable: false,
      required: false,
    });
  });

  it('gắn lỗi 409 vào ô khóa loại', async () => {
    mount((_url, init) => (init.method === 'POST' ? conflict() : page()));
    const dialog = await fillNewType();
    await userEvent.click(dialog.getByRole('button', { name: t('productTypes.save') }));
    expect(await dialog.findByText(t('productTypes.duplicateType'))).toBeVisible();
    expect(dialog.getByLabelText(t('productTypes.key'))).toHaveAccessibleDescription(
      t('productTypes.duplicateType'),
    );
  });

  it('thử lại riêng thuộc tính lỗi sau khi loại và thuộc tính khác đã lưu', async () => {
    const first = {
      ...ATTRIBUTE,
      dataType: 'string',
      required: false,
      filterable: false,
      options: undefined,
    };
    const second = { ...first, id: SECOND_ATTRIBUTE_ID, key: 'origin', label: 'Xuất xứ', sort: 1 };
    let attempts = 0;
    const request = mount((url, init) => {
      if (init.method === 'POST') {
        if (!url.pathname.endsWith('/attributes')) {
          return Response.json(TYPE);
        }
        attempts += 1;
        const answers = [
          new Response(null, { status: 500 }),
          Response.json(second),
          Response.json(first),
        ];
        return answers[attempts - 1] ?? new Response(null, { status: 500 });
      }
      return page();
    });
    const dialog = await fillNewType();
    await addDraft(first.label, first.key);
    await addDraft(second.label, second.key);
    await userEvent.click(dialog.getByRole('button', { name: t('productTypes.save') }));
    expect(await dialog.findByRole('alert')).toHaveTextContent(
      tf('productTypes.partial', { label: first.label, key: first.key }),
    );
    expect(dialog.getByLabelText(t('productTypes.key'))).toHaveAttribute('readonly');
    await userEvent.click(
      dialog.getByRole('button', {
        name: tf('productTypes.retryAttribute', { label: first.label }),
      }),
    );
    expect(await screen.findByText(t('productTypes.retried'))).toBeVisible();
    const changes = writes(request.mock.calls);
    expect(changes).toHaveLength(4);
    expect(changes[1]).toEqual(changes[3]);
    expect(changes[1]?.body).toMatchObject({ key: first.key });
    expect(changes[2]?.body).toMatchObject({ key: second.key });
  });

  it('thử lại PATCH thứ tự mà không POST lại thuộc tính đã được tạo', async () => {
    const created = {
      ...ATTRIBUTE,
      dataType: 'string',
      options: undefined,
      required: false,
      filterable: false,
      sort: 5,
    };
    let patchAttempts = 0;
    const request = mount((url, init) => {
      if (init.method === 'POST') {
        return Response.json(url.pathname.endsWith('/attributes') ? created : TYPE);
      }
      if (init.method === 'PATCH') {
        patchAttempts += 1;
        return patchAttempts === 1
          ? new Response(null, { status: 500 })
          : Response.json({ ...created, sort: 0 });
      }
      return page();
    });
    const dialog = await fillNewType();
    await addDraft(created.label, created.key);
    await userEvent.click(dialog.getByRole('button', { name: t('productTypes.save') }));
    expect(await dialog.findByRole('alert')).toHaveTextContent(created.key);
    await userEvent.click(
      dialog.getByRole('button', {
        name: tf('productTypes.retryAttribute', { label: created.label }),
      }),
    );
    expect(await screen.findByText(t('productTypes.retried'))).toBeVisible();
    const changes = writes(request.mock.calls);
    expect(changes.map(({ method }) => method)).toEqual(['POST', 'POST', 'PATCH', 'PATCH']);
    expect(changes[3]).toEqual(changes[2]);
    expect(changes[3]).toMatchObject({
      path: `/${TYPE.id}/attributes/${created.id}`,
      body: { sort: 0 },
    });
  });

  it('giữ cờ lạ, khóa thuộc tính đã lưu, cập nhật sort và ngừng dùng thuộc tính', async () => {
    const other = {
      ...ATTRIBUTE,
      id: SECOND_ATTRIBUTE_ID,
      key: 'origin',
      label: 'Xuất xứ',
      dataType: 'date' as const,
      options: undefined,
      sort: 1,
    };
    const original = { ...TYPE, attributes: [ATTRIBUTE, other] };
    const request = mount((url, init) => {
      if (init.method !== 'PATCH') {
        return page([original]);
      }
      if (url.pathname.endsWith(TYPE.id)) {
        return Response.json(original);
      }
      return Response.json(url.pathname.endsWith(other.id) ? other : ATTRIBUTE);
    });
    const dialog = await openType();
    const first = within(dialog.getByRole('region', { name: ATTRIBUTE.label }));
    expect(first.getByLabelText(t('productTypes.attributeKey'))).toHaveAttribute('readonly');
    expect(
      first.getByRole('combobox', { name: new RegExp(t('productTypes.dataType')) }),
    ).toBeDisabled();
    expect(first.getByLabelText(t('productTypes.optionKey'))).toHaveAttribute('readonly');
    await userEvent.click(dialog.getByRole('switch', { name: t('productTypes.lot') }));
    await userEvent.click(
      dialog.getByRole('button', { name: tf('productTypes.moveUp', { name: other.label }) }),
    );
    await userEvent.click(first.getByRole('button', { name: t('productTypes.off') }));
    const preview = within(dialog.getByRole('region', { name: t('productTypes.preview') }));
    expect(preview.queryByRole('combobox', { name: /Nhiệt độ/ })).not.toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: t('productTypes.save') }));
    expect(await screen.findByText(t('productTypes.saved'))).toBeVisible();
    expect(writes(request.mock.calls)).toMatchObject([
      {
        path: `/${TYPE.id}`,
        method: 'PATCH',
        body: {
          behaviors: {
            needs_prep: false,
            has_recipe: true,
            track_lot: true,
            track_serial: false,
            has_options: true,
            reserved_flag: false,
          },
        },
      },
      {
        path: `/${TYPE.id}/attributes/${other.id}`,
        method: 'PATCH',
        body: { sort: 0, deprecated: false },
      },
      {
        path: `/${TYPE.id}/attributes/${ATTRIBUTE.id}`,
        method: 'PATCH',
        body: { sort: 1, deprecated: true },
      },
    ]);
  });

  it('xác nhận ngừng dùng loại và chỉ cập nhật trạng thái', async () => {
    const request = mount((_url, init) =>
      init.method === 'PATCH' ? Response.json({ ...TYPE, isActive: false }) : page([TYPE]),
    );
    const dialog = await openType();
    await userEvent.click(dialog.getByRole('button', { name: t('productTypes.off') }));
    const confirm = within(
      screen.getByRole('dialog', { name: tf('productTypes.confirmStop', { name: TYPE.name }) }),
    );
    await userEvent.click(confirm.getByRole('button', { name: t('productTypes.off') }));
    expect(await screen.findByText(t('productTypes.statusSaved'))).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      { path: `/${TYPE.id}`, method: 'PATCH', body: { isActive: false } },
    ]);
  });
});
