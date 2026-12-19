import {
  updateAttributeDefinitionSchema,
  type AttributeDefinition,
  type ProductType,
  type UpdateAttributeDefinition,
} from '@shopflow/contracts';

import { addAttribute, isConflict, updateAttribute } from './product-types-api';
import { attributeInput, type AttributeForm } from './type-form';

export type AttributeFailure = {
  index: number;
  saved?: AttributeDefinition;
  conflict: boolean;
};

type WriteProps = {
  token: string;
  typeId: string;
  entry: { index: number; form: AttributeForm; saved?: AttributeDefinition };
};

function patchFields(form: AttributeForm, sort: number): UpdateAttributeDefinition {
  const { label, required, filterable } = attributeInput(form);
  return updateAttributeDefinitionSchema.parse({
    label,
    required,
    filterable,
    sort,
    deprecated: form.deprecated,
  });
}

function hasChanges(saved: AttributeDefinition, patch: UpdateAttributeDefinition): boolean {
  return Object.entries(patch).some(([key, value]) => Reflect.get(saved, key) !== value);
}

export async function saveAttribute({
  token,
  typeId,
  entry,
}: WriteProps): Promise<AttributeFailure | undefined> {
  const { index, form } = entry;
  let saved = entry.saved;
  try {
    saved ??= await addAttribute(token, typeId, attributeInput(form));
    const patch = patchFields(form, index);
    if (hasChanges(saved, patch)) {
      await updateAttribute(token, typeId, saved.id, patch);
    }
    return undefined;
  } catch (error) {
    return { index, saved, conflict: saved === undefined && isConflict(error) };
  }
}

type SaveList = {
  token: string;
  type: ProductType;
  attributes: AttributeForm[];
};

export async function saveAttributes({
  token,
  type,
  attributes,
}: SaveList): Promise<AttributeFailure[]> {
  const existing = new Map(type.attributes.map((attribute) => [attribute.key, attribute]));
  const failures: AttributeFailure[] = [];
  for (const [index, form] of attributes.entries()) {
    const failure = await saveAttribute({
      token,
      typeId: type.id,
      entry: {
        index,
        form,
        saved: existing.get(form.key),
      },
    });
    if (failure) {
      failures.push(failure);
    }
  }
  return failures;
}
