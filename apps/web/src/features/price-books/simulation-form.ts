import {
  PAGE_SIZE_DEFAULT,
  priceBookSchema,
  priceSimulationQuerySchema,
} from '@shopflow/contracts';
import { z } from 'zod';

import { localDate, toUtc } from './price-book-form';

const MINUTE_LENGTH = 'yyyy-mm-ddThh:mm'.length;
const id = priceBookSchema.innerType().shape.id;
const stamp = z.string().transform(toUtc).pipe(priceSimulationQuerySchema.shape.at);
export const simulationForm = z.object({ branchId: id, variantId: id, at: stamp });
export type SimulationFields = z.input<typeof simulationForm>;
export type SimulationRequest = z.output<typeof simulationForm> & { limit: number };

export function defaultSimulation(branchId: string, variantId: string): SimulationFields {
  return { branchId, variantId, at: localDate(new Date().toISOString()).slice(0, MINUTE_LENGTH) };
}

export function simulationRequest(fields: z.output<typeof simulationForm>): SimulationRequest {
  return { ...fields, limit: PAGE_SIZE_DEFAULT };
}
