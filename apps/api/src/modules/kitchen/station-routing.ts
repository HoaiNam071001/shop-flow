/** A category with its parent, as routing needs it. */
export type CategoryNode = { id: string; parentId: string | null };

/** Bounds the walk up the tree, even if bad data made a cycle (the tree is at most 5 deep). */
const MAX_DEPTH = 16;

/**
 * The station of a category: its own route, else its nearest ancestor's, else the default.
 * Pure, so the rule is tested without a database.
 */
export function stationFor(
  categoryId: string | null,
  parents: ReadonlyMap<string, string | null>,
  routes: ReadonlyMap<string, string>,
  defaultStationId: string | null,
): string | null {
  let current = categoryId;
  for (let depth = 0; current !== null && depth < MAX_DEPTH; depth += 1) {
    const station = routes.get(current);
    if (station !== undefined) {
      return station;
    }
    current = parents.get(current) ?? null;
  }
  return defaultStationId;
}
