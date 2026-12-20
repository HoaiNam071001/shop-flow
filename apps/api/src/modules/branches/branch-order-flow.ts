import { Logger } from '@nestjs/common';
import { DEFAULT_ORDER_FLOW, orderFlowSchema, type OrderFlow } from '@shopflow/contracts';

const logger = new Logger('BranchOrderFlow');

export function readBranchOrderFlow(branchId: string, value: unknown): OrderFlow {
  const result = orderFlowSchema.safeParse(value);
  if (result.success) {
    return result.data;
  }
  logger.warn({ branchId }, 'Invalid stored order flow. Using the default order flow.');
  return structuredClone(DEFAULT_ORDER_FLOW);
}
