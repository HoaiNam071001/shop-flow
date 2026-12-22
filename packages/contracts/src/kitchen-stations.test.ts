import { describe, expect, it } from 'vitest';

import { resolveStation, type RoutedItem } from './kitchen-routing';
import {
  printerInputSchema,
  stationInputSchema,
  type KitchenSetup,
  type PrinterInput,
  type Station,
  type StationInput,
} from './kitchen-stations';

const id = (n: number): string => `0198a000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const DRINK = id(1);
const FOOD = id(2);
const COFFEE = id(10);
const DESSERT = id(11);
const CAKE = id(12);

function station(n: number, settings: Partial<Station> = {}): Station {
  return {
    id: id(100 + n),
    name: `Trạm ${String(n)}`,
    color: '#3e63dd',
    printerId: null,
    productTypeIds: [],
    categoryIds: [],
    autoPrint: true,
    showOnScreen: true,
    isActive: true,
    sort: n,
    ...settings,
  };
}

const BAR = station(1, { productTypeIds: [DRINK] });
const HOT = station(2, { productTypeIds: [FOOD] });
const PASTRY = station(3, { categoryIds: [DESSERT] });
const PACKING = station(4);
const SETUP: KitchenSetup = {
  stations: [BAR, HOT, PASTRY, PACKING],
  printers: [],
  defaultStationId: HOT.id,
};

function item(settings: Partial<RoutedItem> = {}): RoutedItem {
  return { categoryPath: [COFFEE], productTypeId: DRINK, ...settings };
}

describe('resolveStation', () => {
  it('when the product has its own station then that station wins', () => {
    expect(resolveStation(item({ stationId: PACKING.id }), SETUP)).toBe(PACKING.id);
  });

  it('when a parent category has a route then it wins over the product type', () => {
    const cake = item({ categoryPath: [CAKE, DESSERT], productTypeId: FOOD });
    expect(resolveStation(cake, SETUP)).toBe(PASTRY.id);
  });

  it('when no category matches then the product type decides', () => {
    expect(resolveStation(item(), SETUP)).toBe(BAR.id);
  });

  it('when nothing matches then the item goes to the default station', () => {
    expect(resolveStation(item({ productTypeId: id(3) }), SETUP)).toBe(HOT.id);
  });

  it('when the matching stations are stopped then they are skipped', () => {
    const stopped = {
      ...SETUP,
      stations: SETUP.stations.map((s) => (s.id === HOT.id ? s : { ...s, isActive: false })),
    };
    const cake = item({ stationId: PACKING.id, categoryPath: [CAKE, DESSERT] });
    expect(resolveStation(cake, stopped)).toBe(HOT.id);
  });

  it('when the branch has no station then there is none', () => {
    expect(resolveStation(item(), { stations: [], defaultStationId: null })).toBeNull();
  });
});

describe('stationInputSchema', () => {
  const input: StationInput = {
    name: '  Pha chế ',
    color: '#3e63dd',
    printerId: null,
    productTypeIds: [DRINK],
    categoryIds: [],
    autoPrint: true,
    showOnScreen: true,
  };

  it('when the input is valid then the name is trimmed', () => {
    expect(stationInputSchema.parse(input).name).toBe('Pha chế');
  });

  it('when the colour is a hex code then it is stored lower case; a name is rejected', () => {
    expect(stationInputSchema.parse({ ...input, color: '#0F8A7E' }).color).toBe('#0f8a7e');
    expect(stationInputSchema.safeParse({ ...input, color: 'accent' }).success).toBe(false);
  });

  it('when a category repeats then it is rejected', () => {
    const result = stationInputSchema.safeParse({ ...input, categoryIds: [CAKE, CAKE] });
    expect(result.success).toBe(false);
  });
});

describe('printerInputSchema', () => {
  const lan: PrinterInput = {
    name: 'Máy in bếp',
    connection: 'lan',
    host: '192.168.1.51',
    port: 9100,
    paperWidth: 80,
    copies: 2,
  };

  it('when a LAN printer has an address then it is accepted', () => {
    expect(printerInputSchema.safeParse(lan).success).toBe(true);
  });

  it.each([
    ['a LAN printer without an address', { host: null }],
    ['an invalid address', { host: '192.168.1.300' }],
    ['a USB printer with an address', { connection: 'usb' }],
    ['an unknown paper width', { paperWidth: 72 }],
    ['too many copies', { copies: 6 }],
  ])('when it is %s then it is rejected', (_name, change) => {
    expect(printerInputSchema.safeParse({ ...lan, ...change }).success).toBe(false);
  });

  it('when a USB printer has no address then it is accepted', () => {
    const usb = { ...lan, connection: 'usb', host: null, port: null };
    expect(printerInputSchema.safeParse(usb).success).toBe(true);
  });
});
