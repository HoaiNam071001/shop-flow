import { type OptionGroup, type VariantInput } from '@shopflow/contracts';

type Selection = VariantInput['optionValues'];

/** A stable text for a combination, so two variants with the same choices compare equal. */
export function combinationKey(selection: Selection): string {
  return Object.entries(selection)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, value]) => `${group}=${value}`)
    .join('&');
}

function selectionProblem(groups: readonly OptionGroup[], selection: Selection): string | null {
  const wanted = new Set(groups.map((group) => group.id));
  const given = Object.keys(selection);
  if (given.length !== wanted.size || given.some((id) => !wanted.has(id))) {
    return 'A variant must choose exactly one value for each option group of the product';
  }
  for (const group of groups) {
    const value = group.values.find((candidate) => candidate.id === selection[group.id]);
    if (!value) {
      return `The chosen value does not belong to option group "${group.name}"`;
    }
    if (value.deprecated) {
      return `Option value "${value.label}" is no longer offered`;
    }
  }
  return null;
}

/**
 * Checks new variants against the product's option groups and what already exists.
 * Returns a message for the first problem, or null when everything fits.
 */
export function variantProblem(
  groups: readonly OptionGroup[],
  incoming: readonly VariantInput[],
  existing: readonly { sku: string; optionValues: Selection }[] = [],
): string | null {
  const skus = new Set(existing.map((variant) => variant.sku.toLowerCase()));
  const combinations = new Set(existing.map((variant) => combinationKey(variant.optionValues)));
  for (const variant of incoming) {
    const problem = selectionProblem(groups, variant.optionValues);
    if (problem) {
      return problem;
    }
    const sku = variant.sku.toLowerCase();
    const combination = combinationKey(variant.optionValues);
    if (skus.has(sku)) {
      return `SKU "${variant.sku}" is used twice`;
    }
    if (combinations.has(combination)) {
      return 'Two variants have the same combination of options';
    }
    skus.add(sku);
    combinations.add(combination);
  }
  return null;
}
