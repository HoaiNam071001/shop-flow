import {
  ATTRIBUTE_NOT_FILTERABLE,
  attributeOptionSchema,
  attributeTypeCanFilter,
  attributeUrlSchema,
  nonNegativeMoneySchema,
  type AttributeDataType,
  type AttributeDefinition,
} from '@shopflow/contracts';

type FilterValue = string | number | boolean | string[];
export type AttributeMatch = Record<string, FilterValue>;
export type AttributeFilterResult = { match: AttributeMatch } | { problem: string };

const BOOLEAN_TEXT = new Map([
  ['true', true],
  ['false', false],
]);
const VND_AMOUNT = /^\d+$/;

type FilterReader = (
  raw: string,
  options: AttributeDefinition['options'],
) => FilterValue | undefined;

const filterReaders: Record<AttributeDataType, FilterReader> = {
  number: (raw) => {
    const value = Number(raw);
    return raw.trim() !== '' && Number.isFinite(value) ? value : undefined;
  },
  money: (raw) =>
    VND_AMOUNT.test(raw) ? nonNegativeMoneySchema.safeParse(Number(raw)).data : undefined,
  boolean: (raw) => BOOLEAN_TEXT.get(raw),
  enum: (raw, options) => attributeOptionSchema(options).safeParse(raw).data,
  multiselect: (raw, options) => {
    const value = attributeOptionSchema(options).safeParse(raw);
    return value.success ? [value.data] : undefined;
  },
  url: (raw) => attributeUrlSchema.safeParse(raw).data,
  string: (raw) => raw,
  date: (raw) => raw,
  text: () => undefined,
  image: () => undefined,
};

/**
 * Reads a query-string value with the attribute's data type, so the filter matches what
 * `buildAttributesSchema` stored (`12` as a number, `true` as a boolean). Only `filterable`
 * attributes can be filtered: those are the ones the GIN index is meant for.
 */
export function attributeFilter(
  definitions: AttributeDefinition[],
  key: string,
  raw: string,
): AttributeFilterResult {
  const definition = definitions.find((candidate) => candidate.key === key);
  if (!definition?.filterable || !attributeTypeCanFilter(definition.dataType)) {
    return { problem: ATTRIBUTE_NOT_FILTERABLE };
  }
  const value = filterReaders[definition.dataType](raw, definition.options);
  return value === undefined
    ? { problem: 'The value does not match the attribute type' }
    : { match: { [key]: value } };
}
