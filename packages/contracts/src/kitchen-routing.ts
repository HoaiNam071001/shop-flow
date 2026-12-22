import type { KitchenSetup, Station } from './kitchen-stations';

/** What decides where one sent item is prepared. */
export type RoutedItem = {
  /** The product's own station, when it has one (A13). */
  stationId?: string | null;
  /** The product's category first, then each parent up to the root. */
  categoryPath: readonly string[];
  productTypeId: string;
};

type Routing = Pick<KitchenSetup, 'stations' | 'defaultStationId'>;

function routedBy(
  stations: readonly Station[],
  pick: (station: Station) => readonly string[],
  target: string,
): Station | undefined {
  return stations.find((station) => pick(station).includes(target));
}

/**
 * The station an item goes to: the product's own station, then the closest category with a route,
 * then the product type, then the branch default. Stopped stations are skipped. Null when the
 * branch has no active station at all.
 */
export function resolveStation(item: RoutedItem, routing: Routing): string | null {
  const active = routing.stations.filter((station) => station.isActive);
  const own = active.find((station) => station.id === item.stationId);
  if (own) {
    return own.id;
  }
  for (const category of item.categoryPath) {
    const match = routedBy(active, (station) => station.categoryIds, category);
    if (match) {
      return match.id;
    }
  }
  const byType = routedBy(active, (station) => station.productTypeIds, item.productTypeId);
  const fallback = active.find((station) => station.id === routing.defaultStationId);
  return byType?.id ?? fallback?.id ?? null;
}
