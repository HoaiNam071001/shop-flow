import { NEEDS_PREP_BEHAVIOR } from '@shopflow/contracts';

import type { MessageKey } from '@/i18n';

export const BEHAVIORS = [
  { key: NEEDS_PREP_BEHAVIOR, label: 'productTypes.prep', hint: 'productTypes.prepHint' },
  { key: 'has_recipe', label: 'productTypes.recipe', hint: 'productTypes.recipeHint' },
  { key: 'track_lot', label: 'productTypes.lot', hint: 'productTypes.lotHint' },
  { key: 'track_serial', label: 'productTypes.serial', hint: 'productTypes.serialHint' },
] as const satisfies readonly { key: string; label: MessageKey; hint: MessageKey }[];
