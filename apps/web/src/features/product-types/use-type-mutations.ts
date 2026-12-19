import {
  createProductTypeSchema,
  updateProductTypeSchema,
  type ProductType,
} from '@shopflow/contracts';
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';

import { PRODUCT_TYPES_PATH } from '@/lib/catalog-api';

import { saveAttribute, saveAttributes, type AttributeFailure } from './attribute-writes';
import { BEHAVIORS } from './behavior-definitions';
import { createType, updateType } from './product-types-api';
import type { AttributeForm, TypeForm } from './type-form';

type Write =
  | { kind: 'save'; original?: ProductType; values: TypeForm }
  | { kind: 'retry'; type: ProductType; failure: AttributeFailure; form: AttributeForm }
  | { kind: 'status'; type: ProductType };
export type WriteResult = { type: ProductType; failures: AttributeFailure[] };

async function writeType(
  token: string,
  { original, values }: Extract<Write, { kind: 'save' }>,
): Promise<ProductType> {
  const flags = Object.fromEntries(
    BEHAVIORS.map(({ key }) => [key, values.behaviors[key] ?? false]),
  );
  const details = { name: values.name, behaviors: { ...original?.behaviors, ...flags } };
  return original
    ? updateType(token, original.id, updateProductTypeSchema.parse(details))
    : createType(token, createProductTypeSchema.parse({ ...details, key: values.key }));
}

async function write(token: string, job: Write): Promise<WriteResult> {
  switch (job.kind) {
    case 'save': {
      const type = await writeType(token, job);
      const failures = await saveAttributes({ token, type, attributes: job.values.attributes });
      return { type, failures };
    }
    case 'retry': {
      const failure = await saveAttribute({
        token,
        typeId: job.type.id,
        entry: { ...job.failure, form: job.form },
      });
      return { type: job.type, failures: failure ? [failure] : [] };
    }
    case 'status': {
      const body = updateProductTypeSchema.parse({ isActive: !job.type.isActive });
      const type = await updateType(token, job.type.id, body);
      return { type, failures: [] };
    }
  }
}

export function useTypeMutations(token: string): UseMutationResult<WriteResult, Error, Write> {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (job) => write(token, job),
    onSuccess: () => client.invalidateQueries({ queryKey: [PRODUCT_TYPES_PATH] }),
  });
}
