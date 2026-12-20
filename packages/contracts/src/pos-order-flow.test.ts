import { describe, expect, it } from 'vitest';

import {
  DEFAULT_ORDER_FLOW,
  ORDER_STATUS_TRANSITIONS,
  isOrderStatusEnabled,
  orderFlowSchema,
  orderTransitions,
} from './pos-orders';

describe('order flow', () => {
  it('keeps the original transitions by default', () => {
    expect(orderTransitions(DEFAULT_ORDER_FLOW)).toEqual({
      draft: ['confirmed', 'cancelled'],
      confirmed: ['in_progress', 'cancelled'],
      in_progress: ['ready'],
      ready: ['served'],
      served: ['paid'],
      paid: ['refunded'],
      cancelled: [],
      refunded: [],
      merged: [],
    });
    expect(ORDER_STATUS_TRANSITIONS).toEqual(orderTransitions(DEFAULT_ORDER_FLOW));
  });

  it('skips the kitchen steps and lets orders already there continue', () => {
    const flow = orderFlowSchema.parse({ optionalSteps: ['served'] });
    expect(orderTransitions(flow)).toMatchObject({
      confirmed: ['served', 'cancelled'],
      in_progress: ['served'],
      ready: ['served'],
      served: ['paid'],
    });
    expect(isOrderStatusEnabled(flow, 'in_progress')).toBe(false);
    expect(isOrderStatusEnabled(flow, 'ready')).toBe(false);
    expect(isOrderStatusEnabled(flow, 'served')).toBe(true);
    expect(isOrderStatusEnabled(flow, 'paid')).toBe(true);
    expect(isOrderStatusEnabled(flow, 'cancelled')).toBe(true);
  });

  it('allows payment directly after confirmation when all optional steps are disabled', () => {
    expect(orderTransitions({ optionalSteps: [] })).toMatchObject({
      confirmed: ['paid', 'cancelled'],
      in_progress: ['paid'],
      ready: ['paid'],
      served: ['paid'],
    });
  });

  it.each(
    [[], ['served'], ['in_progress', 'ready'], ['served', 'ready', 'in_progress']].map(
      (optionalSteps) => ({ optionalSteps }),
    ),
  )('never goes back to draft with $optionalSteps', (input) => {
    const flow = orderFlowSchema.parse(input);
    const transitions = orderTransitions(flow);
    expect(Object.values(transitions).flat()).not.toContain('draft');
    expect(transitions.in_progress).not.toContain('in_progress');
  });

  it.each(
    [['in_progress'], ['ready'], ['served', 'served']].map((optionalSteps) => ({
      optionalSteps,
    })),
  )('rejects incomplete kitchen pairs and duplicates in $optionalSteps', (input) => {
    const result = orderFlowSchema.safeParse(input);
    expect(result.error?.issues).toEqual([expect.objectContaining({ path: ['optionalSteps'] })]);
  });
});
