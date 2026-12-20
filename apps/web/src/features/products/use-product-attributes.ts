import { zodResolver } from '@hookform/resolvers/zod';
import { buildAttributesSchema, type AttributeDefinition } from '@shopflow/contracts';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { attributeFields, type Attributes } from './attribute-fields';
import { formDefaults, toAttributes } from './attribute-values';

export function useProductAttributes(
  definitions: AttributeDefinition[],
  initial: Attributes,
): UseFormReturn<Attributes> {
  const fields = attributeFields(definitions, initial);
  const validate = zodResolver(buildAttributesSchema(definitions));
  return useForm<Attributes>({
    defaultValues: formDefaults(fields, initial),
    mode: 'onBlur',
    resolver: (values, context, options) =>
      validate(toAttributes(fields, values), context, options),
  });
}
