import { isOrderStatusEnabled, KITCHEN_STEPS, type OrderFlow } from '@shopflow/contracts';

type OrderFlowSwitches = { kitchen: boolean; serving: boolean };

export function orderFlowSwitches(flow: OrderFlow): OrderFlowSwitches {
  return {
    kitchen: KITCHEN_STEPS.every((step) => isOrderStatusEnabled(flow, step)),
    serving: isOrderStatusEnabled(flow, 'served'),
  };
}

export function flowFromSwitches({ kitchen, serving }: OrderFlowSwitches): OrderFlow {
  const optionalSteps: OrderFlow['optionalSteps'] = kitchen ? [...KITCHEN_STEPS] : [];
  if (serving) {
    optionalSteps.push('served');
  }
  return { optionalSteps };
}
