/** Fixed colour swatches for category chips. Business categories are data; map them to a swatch. */
export type CategoryColor = 'orange' | 'green' | 'pink' | 'gold' | 'teal' | 'indigo';

export function categoryColors(category: CategoryColor = 'indigo'): {
  fill: string;
  tint: string;
  ink: string;
} {
  const token = `--cat-${category}`;
  return { fill: `var(${token})`, tint: `var(${token}-tint)`, ink: `var(${token}-ink)` };
}
