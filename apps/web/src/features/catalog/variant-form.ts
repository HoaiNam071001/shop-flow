import { zodResolver } from '@hookform/resolvers/zod';
import { variantInputSchema, ERROR_CODES, type Variant } from '@shopflow/contracts';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';

import { ApiRequestError } from '@/lib/api-client';
const schema = variantInputSchema.extend({
  barcode: variantInputSchema.shape.barcode.removeDefault(),
  optionValues: variantInputSchema.shape.optionValues.removeDefault(),
  isActive: z.boolean(),
});
export type Values = z.infer<typeof schema>;
export function useVariant(variant?: Variant): UseFormReturn<Values> {
  return useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues: {
      sku: variant?.sku,
      basePrice: variant?.basePrice,
      barcode: variant?.barcode ?? null,
      isActive: variant?.isActive ?? true,
      optionValues: variant?.optionValues ?? {},
    },
  });
}
export function conflict(error: unknown): boolean {
  return error instanceof ApiRequestError && error.code === ERROR_CODES.CONFLICT;
}
