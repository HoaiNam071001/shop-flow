import type { Category, KitchenSetup, ProductType, Station } from '@shopflow/contracts';

export type RouteKind = 'productTypeIds' | 'categoryIds';

/** The other active station that takes this target now, if any (A52 "Đang thuộc …"). */
export function ownerOf(
  setup: KitchenSetup,
  kind: RouteKind,
  targetId: string,
  editingId?: string,
): Station | undefined {
  return setup.stations.find(
    (station) => station.id !== editingId && station.isActive && station[kind].includes(targetId),
  );
}

function routedCategories(setup: KitchenSetup): Set<string> {
  return new Set(setup.stations.filter((s) => s.isActive).flatMap((s) => s.categoryIds));
}

function coveredByTree(
  category: Category,
  byId: Map<string, Category>,
  routed: Set<string>,
): boolean {
  const seen = new Set<string>();
  let current: Category | undefined = category;
  while (current && !seen.has(current.id)) {
    if (routed.has(current.id)) {
      return true;
    }
    seen.add(current.id);
    current = current.parentId === null ? undefined : byId.get(current.parentId);
  }
  return false;
}

/**
 * Active categories that neither they nor a parent route to an active station. Empty when every
 * product type that needs preparation has a station, because then the type catches their items.
 */
export function unroutedCategories(
  setup: KitchenSetup,
  categories: readonly Category[],
  prepTypes: readonly ProductType[],
): Category[] {
  const active = setup.stations.filter((station) => station.isActive);
  const typed = new Set(active.flatMap((station) => station.productTypeIds));
  if (active.length === 0 || prepTypes.every((type) => typed.has(type.id))) {
    return [];
  }
  const routed = routedCategories(setup);
  const byId = new Map(categories.map((category) => [category.id, category]));
  return categories.filter(
    (category) => category.isActive && !coveredByTree(category, byId, routed),
  );
}

/** Names of the types and categories a station takes, types first, unknown ids skipped. */
export function routeNames(
  station: Station,
  names: { types: ReadonlyMap<string, string>; categories: ReadonlyMap<string, string> },
): string[] {
  return [
    ...station.productTypeIds.flatMap((id) => names.types.get(id) ?? []),
    ...station.categoryIds.flatMap((id) => names.categories.get(id) ?? []),
  ];
}
