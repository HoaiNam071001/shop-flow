import {
  floorPlanViewSchema,
  savedFloorPlanSchema,
  type FloorPlan,
  type FloorPlanView,
  type SavedFloorPlan,
} from '@shopflow/contracts';

import { getJson, putJson } from '@/lib/api-client';
import { BRANCHES_PATH } from '@/lib/branches';

export type FloorCaller = { token: string; userId: string; branchId: string };
const FLOOR_PLAN_PATH = 'floor-plan';

function path(branchId: string): string {
  return `${BRANCHES_PATH}/${branchId}/${FLOOR_PLAN_PATH}`;
}

export function floorQueryKey({ userId, branchId }: FloorCaller): readonly string[] {
  return [FLOOR_PLAN_PATH, userId, branchId];
}

export function getFloor(caller: FloorCaller, signal: AbortSignal): Promise<FloorPlanView> {
  return getJson(path(caller.branchId), floorPlanViewSchema, { token: caller.token, signal });
}

export function putFloor(caller: FloorCaller, body: FloorPlan): Promise<SavedFloorPlan> {
  return putJson(path(caller.branchId), savedFloorPlanSchema, { token: caller.token, body });
}
