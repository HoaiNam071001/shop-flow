import { z } from 'zod';

import { pageSchema } from './pagination';

/** Kinds of value an attribute can hold. Adding a kind is a code change on purpose: it needs a validator. */
export const ATTRIBUTE_DATA_TYPES = ['string', 'number', 'boolean', 'enum', 'date'] as const;
export type AttributeDataType = (typeof ATTRIBUTE_DATA_TYPES)[number];

export const CATALOG_KEY_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;
export const CATALOG_NAME_MAX_LENGTH = 120;
export const ATTRIBUTES_PER_TYPE_MAX = 50;
export const ENUM_OPTIONS_MAX = 100;
export const CATEGORY_MAX_DEPTH = 5;
export const CATEGORY_MAX_COUNT = 500;

const idSchema = z.string().uuid();
const keySchema = z.string().regex(CATALOG_KEY_PATTERN);
const nameSchema = z.string().trim().min(1).max(CATALOG_NAME_MAX_LENGTH);

const enumOptionSchema = z.object({ value: keySchema, label: nameSchema }).strict();

const attributeFields = {
  key: keySchema,
  label: nameSchema,
  dataType: z.enum(ATTRIBUTE_DATA_TYPES),
  /** Allowed values. Required for `enum`, forbidden for every other kind. */
  options: z.array(enumOptionSchema).min(1).max(ENUM_OPTIONS_MAX).optional(),
  required: z.boolean().default(false),
  /** Marks attributes the UI may offer as filters. Reserved for the GIN index work. */
  filterable: z.boolean().default(false),
};

type OptionsRule = { dataType: AttributeDataType; options?: unknown[] | undefined };

function optionsMatchType(value: OptionsRule, context: z.RefinementCtx): void {
  const isEnum = value.dataType === 'enum';
  if (isEnum && value.options === undefined) {
    context.addIssue({ code: 'custom', path: ['options'], message: 'Enum needs options' });
  }
  if (!isEnum && value.options !== undefined) {
    context.addIssue({ code: 'custom', path: ['options'], message: 'Only enum has options' });
  }
  const values = (value.options ?? []) as { value: string }[];
  if (new Set(values.map((option) => option.value)).size !== values.length) {
    context.addIssue({
      code: 'custom',
      path: ['options'],
      message: 'Option values must be unique',
    });
  }
}

export const attributeDefinitionInputSchema = z
  .object(attributeFields)
  .strict()
  .superRefine(optionsMatchType);

export const attributeDefinitionSchema = z.object({
  id: idSchema,
  ...attributeFields,
  sort: z.number().int(),
  /** Deprecated attributes stay readable on old products but are no longer offered or required. */
  deprecated: z.boolean(),
});

/** Switches that other modules read to turn features on for a type (recipe, batches, serials...). */
const behaviorsSchema = z.record(keySchema, z.boolean());

export const createProductTypeSchema = z
  .object({
    key: keySchema,
    name: nameSchema,
    behaviors: behaviorsSchema.default({}),
    attributes: z.array(attributeDefinitionInputSchema).max(ATTRIBUTES_PER_TYPE_MAX).default([]),
  })
  .strict()
  .superRefine((value, context) => {
    const keys = value.attributes.map((attribute) => attribute.key);
    if (new Set(keys).size !== keys.length) {
      context.addIssue({
        code: 'custom',
        path: ['attributes'],
        message: 'Attribute keys must be unique',
      });
    }
  });

export const updateProductTypeSchema = z
  .object({ name: nameSchema, behaviors: behaviorsSchema, isActive: z.boolean() })
  .partial()
  .strict();

export const updateAttributeDefinitionSchema = z
  .object({
    label: nameSchema,
    required: z.boolean(),
    filterable: z.boolean(),
    deprecated: z.boolean(),
    sort: z.number().int(),
  })
  .partial()
  .strict();

export const productTypeSchema = z.object({
  id: idSchema,
  key: keySchema,
  name: z.string(),
  behaviors: behaviorsSchema,
  isActive: z.boolean(),
  attributes: z.array(attributeDefinitionSchema),
});

/** One page of product types. Same cursor pagination as every other list. */
export const productTypePageSchema = pageSchema(productTypeSchema);

export const createCategorySchema = z
  .object({
    name: nameSchema,
    parentId: idSchema.nullable().default(null),
    sort: z.number().int().default(0),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    isActive: z.boolean(),
    name: nameSchema,
    parentId: idSchema.nullable(),
    sort: z.number().int(),
  })
  .partial()
  .strict();

export const categorySchema = z.object({
  isActive: z.boolean().default(true),
  id: idSchema,
  parentId: idSchema.nullable(),
  name: z.string(),
  sort: z.number().int(),
});

export type AttributeDefinitionInput = z.infer<typeof attributeDefinitionInputSchema>;
export type AttributeDefinition = z.infer<typeof attributeDefinitionSchema>;
export type CreateProductType = z.infer<typeof createProductTypeSchema>;
export type UpdateProductType = z.infer<typeof updateProductTypeSchema>;
export type UpdateAttributeDefinition = z.infer<typeof updateAttributeDefinitionSchema>;
export type ProductType = z.infer<typeof productTypeSchema>;
export type ProductTypePage = z.infer<typeof productTypePageSchema>;
export type CreateCategory = z.infer<typeof createCategorySchema>;
export type UpdateCategory = z.infer<typeof updateCategorySchema>;
export type Category = z.infer<typeof categorySchema>;
