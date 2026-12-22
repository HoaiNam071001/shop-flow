import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { t } from '@/i18n';

import {
  BAR,
  BAR_PRINTER,
  DRINK,
  FOOD,
  HOT,
  RECEIPT_PRINTER,
  SETUP,
  memoryApi,
  mount,
  openDialog,
  choose,
  writes,
} from './stations-test-support';

const FAILURE = 503;

describe('A52 stations', () => {
  it('when the setup loads then each station shows its routes, printer and default badge', async () => {
    mount(memoryApi());

    const table = await screen.findByRole('table', { name: t('stations.list') });
    const bar = within(table).getByRole('row', { name: /Pha chế/ });
    expect(within(bar).getByText(t('stations.isDefault'))).toBeVisible();
    expect(within(bar).getByText(DRINK.name)).toBeVisible();
    expect(within(bar).getByText(BAR_PRINTER.name)).toBeVisible();
    const hot = within(table).getByRole('row', { name: /Bếp nóng/ });
    expect(within(hot).getByText(t('stations.noPrinter'))).toBeVisible();
  });

  it('when some categories have no station then a warning names them', async () => {
    mount(memoryApi());

    expect(await screen.findByText(/1 danh mục chưa thuộc trạm nào \(Cà phê\)/)).toBeVisible();
  });

  it('when a station is created then it sends the picked routes and confirms', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi());
    const dialog = await openDialog(user, t('stations.add'));

    await user.type(dialog.getByLabelText(t('stations.name'), { exact: false }), 'Bếp lạnh');
    await user.click(dialog.getByRole('checkbox', { name: FOOD.name }));
    await choose(user, t('stations.ticketPrinter'), RECEIPT_PRINTER.name);
    await user.click(dialog.getByRole('radio', { name: t('stations.color.teal') }));
    await user.click(dialog.getByRole('button', { name: t('stations.save') }));

    expect(await screen.findByText('Đã lưu trạm Bếp lạnh.')).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      {
        path: 'stations',
        method: 'POST',
        body: {
          name: 'Bếp lạnh',
          color: '#0f8a7e',
          printerId: RECEIPT_PRINTER.id,
          productTypeIds: [FOOD.id],
          categoryIds: [],
          autoPrint: true,
          showOnScreen: true,
        },
      },
    ]);
  });

  it('when a custom colour is picked then its hex code is saved', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi());
    const dialog = await openDialog(user, t('stations.add'));
    await user.type(dialog.getByLabelText(t('stations.name'), { exact: false }), 'Quầy kem');
    await user.click(dialog.getByRole('checkbox', { name: FOOD.name }));

    fireEvent.input(dialog.getByLabelText(t('stations.color.custom')), {
      target: { value: '#123abc' },
    });
    expect(dialog.getByText('Màu khác (#123abc)')).toBeVisible();
    await user.click(dialog.getByRole('button', { name: t('stations.save') }));

    await waitFor(() => {
      expect(writes(request.mock.calls)[0]?.body).toMatchObject({ color: '#123abc' });
    });
  });

  it('when a picked route belongs to another station then the dialog warns it will move', async () => {
    const user = userEvent.setup();
    mount(memoryApi());
    const dialog = await openDialog(user, t('stations.add'));

    const drink = dialog.getByRole('checkbox', { name: DRINK.name });
    expect(drink).toHaveAccessibleDescription('Đang thuộc Pha chế');
    await user.click(drink);

    expect(dialog.getByText(/1 mục đang thuộc trạm khác/)).toBeVisible();
  });

  it('when a station has no rule then the first save warns and the second one saves', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi());
    const dialog = await openDialog(user, t('stations.add'));
    await user.type(dialog.getByLabelText(t('stations.name'), { exact: false }), 'Đóng gói');

    await user.click(dialog.getByRole('button', { name: t('stations.save') }));
    expect(await dialog.findByText(t('stations.noRule'))).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([]);
    await user.click(dialog.getByRole('button', { name: t('stations.save') }));

    await waitFor(() => {
      expect(writes(request.mock.calls)).toHaveLength(1);
    });
  });

  it('when the name is taken then the error shows next to the field', async () => {
    const user = userEvent.setup();
    mount(memoryApi());
    const dialog = await openDialog(user, t('stations.add'));

    await user.type(dialog.getByLabelText(t('stations.name'), { exact: false }), 'pha chế');
    await user.click(dialog.getByRole('checkbox', { name: FOOD.name }));
    await user.click(dialog.getByRole('button', { name: t('stations.save') }));

    expect(await dialog.findByText(t('stations.nameTaken'))).toBeVisible();
  });

  it('when the default station is stopped then nothing is sent; another one asks first', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi());
    const table = await screen.findByRole('table', { name: t('stations.list') });
    const stop = (name: RegExp) =>
      within(within(table).getByRole('row', { name })).getByRole('button', {
        name: t('stations.stop'),
      });

    await user.click(stop(/Pha chế/));
    expect(await screen.findByText(t('stations.defaultLocked'))).toBeVisible();
    await user.click(stop(/Bếp nóng/));
    const confirm = within(screen.getByRole('alertdialog'));
    await user.click(confirm.getByRole('button', { name: t('stations.stop') }));

    expect(await screen.findByText(`Đã ngừng dùng trạm ${HOT.name}.`)).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      { path: `stations/${HOT.id}/active`, method: 'PUT', body: { isActive: false } },
    ]);
  });

  it('when the list cannot load then it offers a retry', async () => {
    let fail = true;
    const api = memoryApi();
    mount((url, init) => (fail ? new Response(null, { status: FAILURE }) : api(url, init)));

    const retry = await screen.findByRole('button', { name: t('error.retry') });
    fail = false;
    await userEvent.click(retry);

    expect(await screen.findByRole('table', { name: t('stations.list') })).toBeVisible();
  });

  it('when the user cannot manage then the screen is read-only', async () => {
    mount(memoryApi(), { manage: false });

    const table = await screen.findByRole('table', { name: t('stations.list') });
    expect(screen.getByText(t('stations.readOnly'))).toBeVisible();
    expect(screen.queryByRole('button', { name: t('stations.add') })).not.toBeInTheDocument();
    expect(
      within(table).queryByRole('button', { name: t('stations.stop') }),
    ).not.toBeInTheDocument();
    expect(within(table).getAllByRole('button', { name: t('stations.view') })).toHaveLength(2);
  });
  it('when a read-only user presses Enter in a dialog then nothing is sent', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi(), { manage: false });
    const table = await screen.findByRole('table', { name: t('stations.list') });
    const bar = within(table).getByRole('row', { name: /Pha chế/ });

    await user.click(within(bar).getByRole('button', { name: t('stations.view') }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText(t('stations.name'), { exact: false }), '{Enter}');

    expect(dialog.getByLabelText(t('stations.name'), { exact: false })).toHaveValue(BAR.name);
    await waitFor(() => {
      expect(dialog.queryByText(t('stations.noRule'))).not.toBeInTheDocument();
    });
    expect(writes(request.mock.calls)).toEqual([]);
  });
});

describe('A52 printers', () => {
  it('when a printer is still assigned then deleting it only explains why', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi(), { tab: 'printers' });
    const table = await screen.findByRole('table', { name: t('printers.list') });
    const row = within(table).getByRole('row', { name: new RegExp(BAR_PRINTER.name) });

    await user.click(within(row).getByRole('button', { name: t('printers.delete') }));

    expect(
      await screen.findByText(`Máy in đang gán cho trạm ${BAR.name}. Gỡ khỏi trạm trước khi xóa.`),
    ).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([]);
  });

  it('when an unused printer is deleted after confirming then it leaves the list', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi(), { tab: 'printers' });
    const table = await screen.findByRole('table', { name: t('printers.list') });
    const row = within(table).getByRole('row', { name: new RegExp(RECEIPT_PRINTER.name) });

    await user.click(within(row).getByRole('button', { name: t('printers.delete') }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: t('printers.delete') }),
    );

    expect(await screen.findByText(`Đã xóa máy in ${RECEIPT_PRINTER.name}.`)).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      { path: `printers/${RECEIPT_PRINTER.id}`, method: 'DELETE', body: undefined },
    ]);
  });

  it('when a LAN printer has a bad address then it is not sent; a fixed one is', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi(), { tab: 'printers' });
    const dialog = await openDialog(user, t('stations.addPrinter'));

    await user.type(dialog.getByLabelText(t('printers.name'), { exact: false }), 'Máy in bếp');
    await user.type(dialog.getByLabelText(t('printers.host'), { exact: false }), '192.168.1.300');
    await user.click(dialog.getByRole('button', { name: t('stations.save') }));
    expect(await dialog.findByText(t('printers.hostInvalid'))).toBeVisible();
    await user.clear(dialog.getByLabelText(t('printers.host'), { exact: false }));
    await user.type(dialog.getByLabelText(t('printers.host'), { exact: false }), '192.168.1.51');
    await user.click(dialog.getByRole('button', { name: t('stations.save') }));

    expect(await screen.findByText('Đã lưu máy in Máy in bếp.')).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      {
        path: 'printers',
        method: 'POST',
        body: {
          name: 'Máy in bếp',
          connection: 'lan',
          host: '192.168.1.51',
          port: 9100,
          paperWidth: 80,
          copies: 1,
        },
      },
    ]);
  });

  it('when a USB printer is added then it has no address and test print stays off', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi(), { tab: 'printers' });
    const dialog = await openDialog(user, t('stations.addPrinter'));

    await user.type(dialog.getByLabelText(t('printers.name'), { exact: false }), 'Máy in tem');
    await choose(user, t('printers.connection'), t('printers.connection.usb'));
    expect(dialog.queryByLabelText(t('printers.host'), { exact: false })).not.toBeInTheDocument();
    expect(dialog.getByRole('button', { name: t('printers.test') })).toBeDisabled();
    await user.click(dialog.getByRole('button', { name: t('stations.save') }));

    await waitFor(() => {
      expect(writes(request.mock.calls)[0]?.body).toMatchObject({
        connection: 'usb',
        host: null,
        port: null,
      });
    });
    expect(SETUP.printers).toHaveLength(2);
  });
});
