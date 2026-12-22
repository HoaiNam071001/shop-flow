import { describe, expect, it } from 'vitest';

import {
  bankAccountInputSchema,
  defaultPaymentMethod,
  paymentMethodInputSchema,
  paymentMethodOrderSchema,
  PAYMENT_METHOD_KINDS,
} from './payment-setup';
import { crc16Ccitt, vietQrPayload } from './payment-vietqr';

const AMOUNT = 10_000;
const BIN = '970436';
const ACCOUNT = '0123456789';

/** Splits a TLV string into tag → value, as a bank app reads it. */
function readFields(text: string): Map<string, string> {
  const fields = new Map<string, string>();
  let at = 0;
  while (at < text.length) {
    const tag = text.slice(at, at + 2);
    const length = Number(text.slice(at + 2, at + 4));
    fields.set(tag, text.slice(at + 4, at + 4 + length));
    at += 4 + length;
  }
  return fields;
}

describe('crc16Ccitt', () => {
  it('when given the standard check string then answers its known checksum', () => {
    expect(crc16Ccitt('123456789')).toBe('29B1');
  });
});

describe('vietQrPayload', () => {
  it('when given an amount and a note then encodes the account, amount, note and checksum', () => {
    const payload = vietQrPayload({
      bin: BIN,
      accountNumber: ACCOUNT,
      amount: AMOUNT,
      note: 'SFHD0042',
    });
    const fields = readFields(payload);
    const merchant = readFields(fields.get('38') ?? '');
    const beneficiary = readFields(merchant.get('01') ?? '');

    expect(fields.get('01')).toBe('12');
    expect(merchant.get('00')).toBe('A000000727');
    expect(merchant.get('02')).toBe('QRIBFTTA');
    expect(beneficiary.get('00')).toBe(BIN);
    expect(beneficiary.get('01')).toBe(ACCOUNT);
    expect(fields.get('53')).toBe('704');
    expect(fields.get('54')).toBe('10000');
    expect(readFields(fields.get('62') ?? '').get('08')).toBe('SFHD0042');
    expect(fields.get('63')).toBe(crc16Ccitt(payload.slice(0, -4)));
  });

  it('when given no amount then makes a static QR without an amount', () => {
    const fields = readFields(vietQrPayload({ bin: BIN, accountNumber: ACCOUNT }));

    expect(fields.get('01')).toBe('11');
    expect(fields.has('54')).toBe(false);
    expect(fields.has('62')).toBe(false);
  });
});

describe('payment setup schemas', () => {
  it('when an account name has accents or lower case then refuses it', () => {
    const base = { bankCode: 'VCB', accountNumber: ACCOUNT };

    expect(
      bankAccountInputSchema.safeParse({ ...base, accountName: 'NGUYEN THI LAN' }).success,
    ).toBe(true);
    expect(
      bankAccountInputSchema.safeParse({ ...base, accountName: 'Nguyễn Thị Lan' }).success,
    ).toBe(false);
  });

  it('when the bank or the number is unknown then refuses the account', () => {
    const base = { accountName: 'NGUYEN THI LAN' };

    expect(
      bankAccountInputSchema.safeParse({ ...base, bankCode: 'XYZ', accountNumber: ACCOUNT })
        .success,
    ).toBe(false);
    expect(
      bankAccountInputSchema.safeParse({ ...base, bankCode: 'VCB', accountNumber: '12345' })
        .success,
    ).toBe(false);
  });

  it('when a transfer prefix has accents or is too long then refuses it', () => {
    const base = { bankAccountId: null, allowManualConfirm: true, requireReference: false };

    expect(paymentMethodInputSchema.safeParse({ ...base, transferPrefix: 'SF' }).success).toBe(
      true,
    );
    expect(paymentMethodInputSchema.safeParse({ ...base, transferPrefix: 'CÀ' }).success).toBe(
      false,
    );
    expect(
      paymentMethodInputSchema.safeParse({ ...base, transferPrefix: 'ABCDEFGHI' }).success,
    ).toBe(false);
  });

  it('when an order repeats or leaves out a method then refuses it', () => {
    const repeated = [...PAYMENT_METHOD_KINDS.slice(1), 'cash', 'cash'];

    expect(paymentMethodOrderSchema.safeParse({ kinds: [...PAYMENT_METHOD_KINDS] }).success).toBe(
      true,
    );
    expect(
      paymentMethodOrderSchema.safeParse({ kinds: PAYMENT_METHOD_KINDS.slice(1) }).success,
    ).toBe(false);
    expect(paymentMethodOrderSchema.safeParse({ kinds: repeated.slice(1) }).success).toBe(false);
  });

  it('when a branch never saved a method then only cash is on and card asks for a reference', () => {
    expect(defaultPaymentMethod('cash').enabled).toBe(true);
    expect(defaultPaymentMethod('vietqr').enabled).toBe(false);
    expect(defaultPaymentMethod('card').requireReference).toBe(true);
  });
});
