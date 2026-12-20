import { describe, expect, it } from 'vitest';

import { flowFromSwitches, orderFlowSwitches } from '@/features/branches/order-flow-form';

describe('branch order flow switches', () => {
  it.each([
    { kitchen: true, serving: true, optionalSteps: ['in_progress', 'ready', 'served'] },
    { kitchen: false, serving: true, optionalSteps: ['served'] },
    { kitchen: true, serving: false, optionalSteps: ['in_progress', 'ready'] },
    { kitchen: false, serving: false, optionalSteps: [] },
  ])('round-trips kitchen=$kitchen and serving=$serving', ({ kitchen, serving, optionalSteps }) => {
    const switches = { kitchen, serving };
    const flow = flowFromSwitches(switches);
    expect(flow).toEqual({ optionalSteps });
    expect(orderFlowSwitches(flow)).toEqual(switches);
  });
});
