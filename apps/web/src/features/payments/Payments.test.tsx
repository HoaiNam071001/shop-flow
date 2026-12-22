import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { t } from '@/i18n';

import {
  CENTER,
  DEFAULT_METHODS,
  DISTRICT,
  MB,
  SETUP,
  choose,
  memoryApi,
  mount,
  rowOf,
  writes,
} from './payments-test-support';

const methodsPath = `branches/${CENTER.id}/payment-methods`;

describe('A53 payment methods', () => {
  it('when the setup loads then each method shows its account and the VietQR gap is flagged', async () => {
    mount(memoryApi());

    expect(await screen.findByRole('table', { name: t('payments.methods') })).toBeVisible();
    expect(rowOf(/^Chuyển khoản/).getByText('Vietcombank ••••••6789')).toBeVisible();
    expect(rowOf(/^VietQR/).getByText(t('payments.noAccountChosen'))).toBeVisible();
    expect(screen.getByText(t('payments.qrWarning'))).toBeVisible();
    expect(rowOf(/^Tiền mặt/).getByRole('switch')).toBeDisabled();
    expect(rowOf(/^Ví nội bộ/).getByText(t('payments.unsupported'))).toBeVisible();
  });

  it('when card is switched on then the branch saves it and says so', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi());

    await user.click(await screen.findByRole('switch', { name: 'Bật Thẻ' }));

    expect(await screen.findByText('Đã bật Thẻ ở CN Trung tâm.')).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      { path: `${methodsPath}/card/enabled`, method: 'PUT', body: { enabled: true } },
    ]);
  });

  it('when there is no account then a bank method is not switched on', async () => {
    const user = userEvent.setup();
    const request = mount(
      memoryApi({
        ...SETUP,
        accounts: [],
        branches: SETUP.branches.map((branch) => ({ ...branch, methods: DEFAULT_METHODS })),
      }),
    );

    await user.click(await screen.findByRole('switch', { name: 'Bật Chuyển khoản' }));

    expect(await screen.findByText(t('payments.needAccount'))).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([]);
  });

  it('when VietQR is configured then the picked account and prefix are saved', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi());
    await screen.findByRole('table', { name: t('payments.methods') });

    await user.click(rowOf(/^VietQR/).getByRole('button', { name: t('payments.configure') }));
    const dialog = within(screen.getByRole('dialog'));
    await choose(user, t('payments.method.account'), 'MB Bank ••••••3210');
    await user.type(dialog.getByLabelText(t('payments.method.prefix')), 'LAN');
    expect(dialog.getByText(/ví dụ LANHD0042/)).toBeVisible();
    await user.click(dialog.getByRole('button', { name: t('payments.save') }));

    expect(await screen.findByText('Đã lưu cấu hình VietQR.')).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      {
        path: `${methodsPath}/vietqr`,
        method: 'PUT',
        body: {
          bankAccountId: MB.id,
          transferPrefix: 'LAN',
          allowManualConfirm: true,
          requireReference: false,
        },
      },
    ]);
    expect(screen.queryByText(t('payments.qrWarning'))).not.toBeInTheDocument();
  });

  it('when the prefix has accents then the dialog refuses it', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi());
    await screen.findByRole('table', { name: t('payments.methods') });

    await user.click(rowOf(/^Chuyển khoản/).getByRole('button', { name: t('payments.configure') }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText(t('payments.method.prefix')), 'Đ');
    await user.click(dialog.getByRole('button', { name: t('payments.save') }));

    expect(await dialog.findByText('Chỉ dùng chữ không dấu và số, tối đa 8 ký tự.')).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([]);
  });

  it('when a method moves down then the new till order is saved', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi());

    await user.click(await screen.findByRole('button', { name: 'Đưa Tiền mặt xuống' }));

    await waitFor(() => {
      expect(writes(request.mock.calls)).toEqual([
        {
          path: `${methodsPath}/order`,
          method: 'PUT',
          body: { kinds: ['transfer', 'cash', 'vietqr', 'card', 'wallet'] },
        },
      ]);
    });
  });

  it('when another branch is picked then its own methods show', async () => {
    const user = userEvent.setup();
    mount(memoryApi());
    await screen.findByRole('table', { name: t('payments.methods') });

    await choose(user, t('payments.branch'), DISTRICT.name);

    expect(rowOf(/^Chuyển khoản/).getByRole('switch')).not.toBeChecked();
    expect(screen.queryByText(t('payments.qrWarning'))).not.toBeInTheDocument();
  });

  it('when the rounding changes then it saves and the example follows', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi());
    await screen.findByRole('table', { name: t('payments.methods') });

    await choose(user, t('payments.rounding.unit'), '500 đ');

    expect(await screen.findByText(/Ví dụ 52\.340 đ thành 52\.500 đ/)).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      { path: 'payment-setup/rounding', method: 'PUT', body: { unit: 500, mode: 'nearest' } },
    ]);
  });

  it('when the user only reads then every control is disabled and nothing can be added', async () => {
    mount(memoryApi(), { manage: false, tab: 'accounts' });

    await screen.findByRole('row', { name: /^Vietcombank/ });
    expect(screen.getByText(t('payments.readOnly'))).toBeVisible();
    expect(
      screen.queryByRole('button', { name: t('payments.addAccount') }),
    ).not.toBeInTheDocument();
    expect(
      rowOf(/^Vietcombank/).getByRole('button', { name: t('payments.accounts.delete') }),
    ).toBeDisabled();
  });
});

describe('A53 receiving accounts', () => {
  it('when the list loads then numbers are masked and the branches using each are named', async () => {
    mount(memoryApi(), { tab: 'accounts' });

    const vcb = within(await screen.findByRole('row', { name: /^Vietcombank/ }));
    expect(vcb.getByText('••••••6789')).toBeVisible();
    expect(vcb.getByText(CENTER.name)).toBeVisible();
    expect(rowOf(/^MB Bank/).getByText(t('payments.accounts.unused'))).toBeVisible();
  });

  it('when an account is added then it is sent with a scannable VietQR preview', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi(), { tab: 'accounts' });

    await user.click(await screen.findByRole('button', { name: t('payments.addAccount') }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(
      dialog.getByLabelText(t('payments.account.number'), { exact: false }),
      '1122334455',
    );
    await user.type(
      dialog.getByLabelText(t('payments.account.owner'), { exact: false }),
      'TRAN VAN AN',
    );
    expect(dialog.getByRole('img', { name: t('payments.account.qrLabel') })).toBeVisible();
    await user.click(dialog.getByRole('button', { name: t('payments.save') }));

    expect(await screen.findByText(t('payments.account.saved'))).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      {
        path: 'bank-accounts',
        method: 'POST',
        body: { bankCode: 'VCB', accountNumber: '1122334455', accountName: 'TRAN VAN AN' },
      },
    ]);
  });

  it('when the number or the owner name is wrong then the errors show by the fields', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi(), { tab: 'accounts' });

    await user.click(await screen.findByRole('button', { name: t('payments.addAccount') }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText(t('payments.account.number'), { exact: false }), '123');
    await user.type(
      dialog.getByLabelText(t('payments.account.owner'), { exact: false }),
      'Trần An',
    );
    await user.click(dialog.getByRole('button', { name: t('payments.save') }));

    expect(await dialog.findByText('Số tài khoản gồm 6 đến 19 chữ số.')).toBeVisible();
    expect(dialog.getByText('Viết hoa, không dấu, từ 3 ký tự.')).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([]);
  });

  it('when a used account is deleted then it is refused before asking', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi(), { tab: 'accounts' });

    await user.click(
      within(await screen.findByRole('row', { name: /^Vietcombank/ })).getByRole('button', {
        name: t('payments.accounts.delete'),
      }),
    );

    expect(await screen.findByText(t('payments.accounts.inUse'))).toBeVisible();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(writes(request.mock.calls)).toEqual([]);
  });

  it('when an unused account is deleted then it asks first and then removes it', async () => {
    const user = userEvent.setup();
    const request = mount(memoryApi(), { tab: 'accounts' });

    await user.click(
      within(await screen.findByRole('row', { name: /^MB Bank/ })).getByRole('button', {
        name: t('payments.accounts.delete'),
      }),
    );
    const confirm = within(screen.getByRole('alertdialog'));
    await user.click(confirm.getByRole('button', { name: t('payments.accounts.deleteAction') }));

    expect(await screen.findByText(t('payments.accounts.deleted'))).toBeVisible();
    expect(writes(request.mock.calls)).toEqual([
      { path: `bank-accounts/${MB.id}`, method: 'DELETE', body: undefined },
    ]);
    expect(screen.queryByRole('row', { name: /^MB Bank/ })).not.toBeInTheDocument();
  });
});
