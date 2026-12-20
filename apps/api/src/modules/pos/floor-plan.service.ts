import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  type FloorPlan,
  type FloorPlanView,
  type SavedFloorPlan,
  type PermissionKey,
} from '@shopflow/contracts';

import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { type FloorBranch } from './floor-branch';
import { FloorPlanRepository } from './floor-plan.repository';
import { notFound } from './order-errors';

@Injectable()
export class FloorPlanService {
  constructor(private readonly repository: FloorPlanRepository) {}

  get(auth: AuthContext, branchId: string): Promise<FloorPlanView> {
    return this.repository.get(this.scope(auth, branchId, PERMISSIONS.TABLE_VIEW));
  }

  save(auth: AuthContext, branchId: string, plan: FloorPlan): Promise<SavedFloorPlan> {
    return this.repository.save(
      this.scope(auth, branchId, PERMISSIONS.BRANCH_MANAGE),
      plan,
      auth.userId,
    );
  }

  private scope(auth: AuthContext, branchId: string, permission: PermissionKey): FloorBranch {
    if (!isBranchInScope(branchScopeFor(auth, permission), branchId)) {
      throw notFound('Branch');
    }
    return { organizationId: auth.organizationId, branchId };
  }
}
