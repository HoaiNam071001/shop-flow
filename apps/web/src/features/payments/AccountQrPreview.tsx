import { findBank, vietQrPayload } from '@shopflow/contracts';
import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';
import { useWatch, type Control } from 'react-hook-form';

import { QrSvg } from '@/components/QrSvg';
import { t, tf } from '@/i18n';

import type { AccountForm } from './account-form';
import styles from './payments.module.css';

/** The test amount of the preview: small enough to scan and send for a check. */
const PREVIEW_AMOUNT = 10_000;

/** A real VietQR for the account being typed, so the owner can scan it before saving. */
export function AccountQrPreview({ control }: { control: Control<AccountForm> }): ReactNode {
  const [bankCode, accountNumber] = useWatch({ control, name: ['bankCode', 'accountNumber'] });
  const bank = findBank(bankCode);
  const payload = vietQrPayload({
    bin: bank?.bin ?? '',
    accountNumber: accountNumber.trim(),
    amount: PREVIEW_AMOUNT,
  });
  return (
    <div className={styles.qrPreview}>
      <span className={styles.qr}>
        <QrSvg text={payload} label={t('payments.account.qrLabel')} />
      </span>
      <p className={styles.hint}>
        {tf('payments.account.qrHint', { amount: formatMoney(PREVIEW_AMOUNT) })}
      </p>
    </div>
  );
}
