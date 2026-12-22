import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  type KitchenSetup,
  type PermissionKey,
  type PrinterInput,
  type StationInput,
} from '@shopflow/contracts';

import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { notFound } from './kitchen-errors';
import { type KitchenBranch } from './kitchen-rows';
import { KitchenSetupRepository, type KitchenStep } from './kitchen-setup.repository';
import { createPrinter, deletePrinter, updatePrinter } from './printer-writes';
import {
  arrangeStations,
  createStation,
  setDefaultStation,
  setStationActive,
  updateStation,
} from './station-writes';

/** A52: stations, their routes and the printers of one branch. */
@Injectable()
export class KitchenSetupService {
  constructor(private readonly repository: KitchenSetupRepository) {}

  get(auth: AuthContext, branchId: string): Promise<KitchenSetup> {
    return this.repository.get(this.scope(auth, branchId, PERMISSIONS.MENU_VIEW));
  }

  createStation(auth: AuthContext, branchId: string, input: StationInput): Promise<KitchenSetup> {
    return this.manage(auth, branchId, (write, before) => createStation(write, before, input));
  }

  updateStation(
    auth: AuthContext,
    target: { branchId: string; id: string },
    input: StationInput,
  ): Promise<KitchenSetup> {
    return this.manage(auth, target.branchId, (write, before) =>
      updateStation(write, before, target.id, input),
    );
  }

  setStationActive(
    auth: AuthContext,
    target: { branchId: string; id: string },
    isActive: boolean,
  ): Promise<KitchenSetup> {
    return this.manage(auth, target.branchId, (write, before) =>
      setStationActive(write, before, target.id, isActive),
    );
  }

  arrangeStations(auth: AuthContext, branchId: string, ids: string[]): Promise<KitchenSetup> {
    return this.manage(auth, branchId, (write, before) => arrangeStations(write, before, ids));
  }

  setDefaultStation(auth: AuthContext, branchId: string, stationId: string): Promise<KitchenSetup> {
    return this.manage(auth, branchId, (write, before) =>
      setDefaultStation(write, before, stationId),
    );
  }

  createPrinter(auth: AuthContext, branchId: string, input: PrinterInput): Promise<KitchenSetup> {
    return this.manage(auth, branchId, (write, before) => createPrinter(write, before, input));
  }

  updatePrinter(
    auth: AuthContext,
    target: { branchId: string; id: string },
    input: PrinterInput,
  ): Promise<KitchenSetup> {
    return this.manage(auth, target.branchId, (write, before) =>
      updatePrinter(write, before, target.id, input),
    );
  }

  deletePrinter(
    auth: AuthContext,
    target: { branchId: string; id: string },
  ): Promise<KitchenSetup> {
    return this.manage(auth, target.branchId, (write, before) =>
      deletePrinter(write, before, target.id),
    );
  }

  private manage(auth: AuthContext, branchId: string, step: KitchenStep): Promise<KitchenSetup> {
    const scope = this.scope(auth, branchId, PERMISSIONS.BRANCH_MANAGE);
    return this.repository.write(scope, auth.userId, step);
  }

  /** A branch outside the caller's scope answers 404, like one that does not exist. */
  private scope(auth: AuthContext, branchId: string, permission: PermissionKey): KitchenBranch {
    if (!isBranchInScope(branchScopeFor(auth, permission), branchId)) {
      throw notFound('Branch');
    }
    return { organizationId: auth.organizationId, branchId };
  }
}
