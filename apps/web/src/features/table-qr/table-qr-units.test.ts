import { describe, expect, it } from 'vitest';

import { qrModules } from '@/lib/qr-matrix';

import { EMPTY_QR_TEMPLATE, loadQrTemplate, paginate, saveQrTemplate } from './qr-template';
import { tableQrUrl } from './table-qr-url';

describe('paginate', () => {
  it('splits the cards into pages of the sheet size', () => {
    expect(paginate([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(paginate([], 6)).toEqual([]);
  });
});

describe('tableQrUrl', () => {
  it('opens this app at the table route', () => {
    const url = tableQrUrl('abc', { origin: 'https://shop.example', pathname: '/app/' });
    expect(url).toBe('https://shop.example/app/#/t/abc');
  });
});

describe('qrModules', () => {
  it('is square, repeatable and differs per address', () => {
    const first = qrModules('https://shop.example/#/t/aaaaaaaaaaaaaaaaaaaaaa');
    expect(first.dark.length).toBeGreaterThan(0);
    expect(first.dark.every(([x, y]) => x < first.size && y < first.size)).toBe(true);
    expect(qrModules('https://shop.example/#/t/aaaaaaaaaaaaaaaaaaaaaa')).toEqual(first);
    expect(qrModules('https://shop.example/#/t/bbbbbbbbbbbbbbbbbbbbbb')).not.toEqual(first);
  });
});

describe('template storage', () => {
  it('restores what the branch saved and falls back on bad data', () => {
    window.localStorage.clear();
    expect(loadQrTemplate('b1', EMPTY_QR_TEMPLATE)).toEqual(EMPTY_QR_TEMPLATE);
    saveQrTemplate('b1', { ...EMPTY_QR_TEMPLATE, paper: 'tent', title: 'Quán' });
    expect(loadQrTemplate('b1', EMPTY_QR_TEMPLATE)).toMatchObject({ paper: 'tent', title: 'Quán' });
    expect(loadQrTemplate('b2', EMPTY_QR_TEMPLATE)).toEqual(EMPTY_QR_TEMPLATE);
    window.localStorage.setItem('shopflow.tableQr.template.b3', '{not json');
    expect(loadQrTemplate('b3', EMPTY_QR_TEMPLATE)).toEqual(EMPTY_QR_TEMPLATE);
    window.localStorage.setItem('shopflow.tableQr.template.b4', '{"paper":"a3"}');
    expect(loadQrTemplate('b4', EMPTY_QR_TEMPLATE)).toEqual(EMPTY_QR_TEMPLATE);
  });
});
