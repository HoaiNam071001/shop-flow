import {
  MODIFIERS_PER_GROUP_MAX,
  PRODUCT_NAME_MAX_LENGTH,
  createModifierGroupSchema,
  createModifierSchema,
  modifierSchema,
  type ModifierGroup,
} from '@shopflow/contracts';
import { z } from 'zod';

import { t, tf } from '@/i18n';
import { normalizeSearch } from '@/lib/normalize-search';

export const SINGLE = 'single';
export const MULTI = 'multi';
export const ALL = 'all';
export const REQUIRED = 'yes';
export const OPTIONAL = 'no';
const SINGLE_MAX = 1;
const DEFAULT_MULTI_MAX = 3;

const groupFields = createModifierGroupSchema.innerType().shape;
const valueFields = createModifierSchema.shape;

function nameSchema(required: 'modifierGroups.nameRequired' | 'modifierGroups.valueNameRequired') {
  return z
    .string()
    .trim()
    .min(1, t(required))
    .max(
      PRODUCT_NAME_MAX_LENGTH,
      tf('modifierGroups.nameTooLong', { max: PRODUCT_NAME_MAX_LENGTH }),
    );
}

const valueForm = z.object({
  serverId: modifierSchema.shape.id.optional(),
  name: nameSchema('modifierGroups.valueNameRequired'),
  isActive: valueFields.isActive.removeDefault(),
  priceDelta: z
    .number({ invalid_type_error: t('modifierGroups.priceInvalid') })
    .refine(
      (value) => valueFields.priceDelta.safeParse(value).success,
      t('modifierGroups.priceInvalid'),
    ),
});

const formFields = z.object({
  name: nameSchema('modifierGroups.nameRequired'),
  isActive: groupFields.isActive.removeDefault(),
  mode: z.enum([SINGLE, MULTI]),
  required: z.enum([REQUIRED, OPTIONAL]),
  minSelect: z.number().optional(),
  maxSelect: z.number().optional(),
  values: z.array(valueForm).max(MODIFIERS_PER_GROUP_MAX),
});

export type ModifierGroupForm = z.infer<typeof formFields>;
export type ModifierFormValue = z.infer<typeof valueForm>;

function checkNames(values: ModifierFormValue[], ctx: z.RefinementCtx): void {
  const seen = new Map<string, number[]>();
  values.forEach(({ name, isActive }, index) => {
    if (isActive && name !== '') {
      const normalized = normalizeSearch(name);
      seen.set(normalized, [...(seen.get(normalized) ?? []), index]);
    }
  });
  for (const indexes of seen.values()) {
    if (indexes.length > 1) {
      for (const index of indexes) {
        ctx.addIssue({
          code: 'custom',
          path: ['values', index, 'name'],
          message: t('modifierGroups.duplicate'),
        });
      }
    }
  }
}

function checkBounds(values: ModifierGroupForm, active: number, ctx: z.RefinementCtx): void {
  const min = groupFields.minSelect.removeDefault().safeParse(values.minSelect);
  const max = groupFields.maxSelect.removeDefault().safeParse(values.maxSelect);
  if (!min.success) {
    ctx.addIssue({ code: 'custom', path: ['minSelect'], message: t('modifierGroups.minInvalid') });
  }
  if (!max.success) {
    ctx.addIssue({ code: 'custom', path: ['maxSelect'], message: t('modifierGroups.maxInvalid') });
    return;
  }
  if (min.success && min.data > max.data) {
    ctx.addIssue({ code: 'custom', path: ['minSelect'], message: t('modifierGroups.bounds') });
  }
  if (max.data > active) {
    ctx.addIssue({ code: 'custom', path: ['maxSelect'], message: t('modifierGroups.maxActive') });
  }
}

export const modifierGroupFormSchema = formFields.superRefine((form, ctx) => {
  const active = form.values.filter((value) => value.isActive).length;
  if (active === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['values', 'root'],
      message: t('modifierGroups.activeRequired'),
    });
  }
  if (form.mode === MULTI) {
    checkBounds(form, active, ctx);
  }
  checkNames(form.values, ctx);
});

const formIndexSchema = z.custom<`${number}`>(
  (value) => typeof value === 'string' && /^\d+$/.test(value),
);

export function valuePath(index: number): `values.${number}` {
  return `values.${formIndexSchema.parse(String(index))}`;
}

export function bySort<T extends { sort: number; id: string }>(left: T, right: T): number {
  return left.sort - right.sort || left.id.localeCompare(right.id);
}

export function groupMode(group: ModifierGroup): typeof SINGLE | typeof MULTI {
  return group.maxSelect > SINGLE_MAX ? MULTI : SINGLE;
}

export function blankValue(): ModifierFormValue {
  return { name: '', priceDelta: 0, isActive: true };
}

export function defaultValues(group?: ModifierGroup): ModifierGroupForm {
  if (!group) {
    return {
      name: '',
      mode: SINGLE,
      required: REQUIRED,
      isActive: true,
      minSelect: 0,
      maxSelect: DEFAULT_MULTI_MAX,
      values: [blankValue()],
    };
  }
  const mode = groupMode(group);
  return {
    name: group.name,
    mode,
    required: group.minSelect === 0 ? OPTIONAL : REQUIRED,
    isActive: group.isActive,
    minSelect: group.minSelect,
    maxSelect: mode === MULTI ? group.maxSelect : DEFAULT_MULTI_MAX,
    values: [...group.modifiers].sort(bySort).map(({ id, name, priceDelta, isActive }) => ({
      serverId: id,
      name,
      priceDelta,
      isActive,
    })),
  };
}

export function groupInput({
  name,
  mode,
  required,
  isActive,
  minSelect,
  maxSelect,
}: ModifierGroupForm): Pick<ModifierGroup, 'name' | 'isActive' | 'minSelect' | 'maxSelect'> {
  if (mode === SINGLE) {
    return { name, isActive, minSelect: required === REQUIRED ? 1 : 0, maxSelect: SINGLE_MAX };
  }
  return {
    name,
    isActive,
    minSelect: groupFields.minSelect.removeDefault().parse(minSelect),
    maxSelect: groupFields.maxSelect.removeDefault().parse(maxSelect),
  };
}
