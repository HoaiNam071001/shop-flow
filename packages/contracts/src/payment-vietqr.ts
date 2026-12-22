/**
 * VietQR payload (EMVCo merchant-presented QR as profiled by NAPAS for account transfers). The
 * till and the A53 preview both draw a QR from this string; bank apps read the account, the
 * amount and the transfer note from it.
 */
export type VietQrRequest = {
  bin: string;
  accountNumber: string;
  /** Integer VND. Leave out for a QR the payer types the amount into. */
  amount?: number;
  /** Transfer note, e.g. prefix + order code. Latin letters and digits. */
  note?: string;
};

const TAG = {
  format: '00',
  method: '01',
  merchant: '38',
  currency: '53',
  amount: '54',
  country: '58',
  extra: '62',
  crc: '63',
} as const;
const FORMAT_VERSION = '01';
const STATIC_QR = '11';
const DYNAMIC_QR = '12';
const NAPAS_GUID = 'A000000727';
const TO_ACCOUNT_SERVICE = 'QRIBFTTA';
const VND_NUMERIC = '704';
const COUNTRY_VN = 'VN';
const MERCHANT_GUID = '00';
const MERCHANT_BENEFICIARY = '01';
const MERCHANT_SERVICE = '02';
const BENEFICIARY_BIN = '00';
const BENEFICIARY_ACCOUNT = '01';
const EXTRA_PURPOSE = '08';
const LENGTH_DIGITS = 2;
const CRC_LENGTH = '04';
const CRC_HEX_DIGITS = 4;
const CRC_INITIAL = 0xffff;
const CRC_POLYNOMIAL = 0x1021;
const CRC_TOP_BIT = 0x8000;
const CRC_MASK = 0xffff;
const BYTE_BITS = 8;
const HEX = 16;

function field(tag: string, value: string): string {
  return `${tag}${String(value.length).padStart(LENGTH_DIGITS, '0')}${value}`;
}

/** CRC-16/CCITT-FALSE, the checksum EMVCo QR codes end with. The payload is ASCII only. */
export function crc16Ccitt(text: string): string {
  let crc = CRC_INITIAL;
  for (let at = 0; at < text.length; at += 1) {
    crc ^= text.charCodeAt(at) << BYTE_BITS;
    for (let bit = 0; bit < BYTE_BITS; bit += 1) {
      crc = crc & CRC_TOP_BIT ? (crc << 1) ^ CRC_POLYNOMIAL : crc << 1;
      crc &= CRC_MASK;
    }
  }
  return crc.toString(HEX).toUpperCase().padStart(CRC_HEX_DIGITS, '0');
}

export function vietQrPayload(request: VietQrRequest): string {
  const beneficiary =
    field(BENEFICIARY_BIN, request.bin) + field(BENEFICIARY_ACCOUNT, request.accountNumber);
  const merchant =
    field(MERCHANT_GUID, NAPAS_GUID) +
    field(MERCHANT_BENEFICIARY, beneficiary) +
    field(MERCHANT_SERVICE, TO_ACCOUNT_SERVICE);
  const parts = [
    field(TAG.format, FORMAT_VERSION),
    field(TAG.method, request.amount === undefined ? STATIC_QR : DYNAMIC_QR),
    field(TAG.merchant, merchant),
    field(TAG.currency, VND_NUMERIC),
    request.amount === undefined ? '' : field(TAG.amount, String(request.amount)),
    field(TAG.country, COUNTRY_VN),
    request.note ? field(TAG.extra, field(EXTRA_PURPOSE, request.note)) : '',
  ];
  const body = `${parts.join('')}${TAG.crc}${CRC_LENGTH}`;
  return `${body}${crc16Ccitt(body)}`;
}
