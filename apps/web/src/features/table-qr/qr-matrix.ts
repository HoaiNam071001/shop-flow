import { create } from 'qrcode';

const QR_MARGIN_MODULES = 0;

/** The dark modules of a QR code for `text`, as `[x, y]` pairs on a `size` × `size` grid. */
export function qrModules(text: string): { size: number; dark: [number, number][] } {
  const { modules } = create(text, { errorCorrectionLevel: 'M' });
  const dark: [number, number][] = [];
  for (let y = 0; y < modules.size; y += 1) {
    for (let x = 0; x < modules.size; x += 1) {
      if (modules.get(x, y)) {
        dark.push([x + QR_MARGIN_MODULES, y + QR_MARGIN_MODULES]);
      }
    }
  }
  return { size: modules.size + QR_MARGIN_MODULES * 2, dark };
}
