import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  FLOOR_PLAN_CONFLICTS,
  type FloorPlan,
  type FloorPlanView,
  type SavedFloorPlan,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { AUDIT_ACTIONS, AuditService } from '@/modules/audit';
import { PrismaService } from '@/prisma/prisma.service';

import { advanceFloorVersion, type FloorBranch } from './floor-branch';
import { readFloor } from './floor-plan-rows';
import {
  removeFloorTables,
  stageFloorCodes,
  validateFloorTables,
  writeFloorTables,
} from './floor-table-writes';
import { removeFloorZones, stageFloorZones, writeFloorZone } from './floor-zone-writes';
import { conflict } from './order-errors';

const FLOOR_WRITE_TIMEOUT_MS = 60_000;

@Injectable()
export class FloorPlanRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  get(scope: FloorBranch): Promise<FloorPlanView> {
    return this.prisma.$transaction((tx) => readFloor(tx, scope), {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    });
  }

  async save(scope: FloorBranch, plan: FloorPlan, actorId: string): Promise<SavedFloorPlan> {
    return orConflict(
      this.prisma.$transaction(
        async (tx) => {
          await advanceFloorVersion(tx, scope, plan.version);
          const snapshot = await readFloor(tx, scope);
          const rows = await tx.posTable.findMany({ where: scope });
          validateFloorTables(rows, plan);
          const retained = new Set(
            plan.zones.flatMap((zone) => zone.tables.map((table) => table.id)),
          );
          const removed = rows.filter((row) => row.isActive && !retained.has(row.id));
          const archivedTableIds = await removeFloorTables(tx, scope, removed);
          await this.checkReservedCodes(tx, scope, plan);
          const obsoleteZones = await stageFloorZones(tx, scope, snapshot, plan);
          await stageFloorCodes(tx, scope, rows, plan);
          for (const [sort, zone] of plan.zones.entries()) {
            const zoneId = await writeFloorZone(tx, scope, zone, sort);
            await writeFloorTables(tx, scope, zone, zoneId);
          }
          await removeFloorZones(tx, scope, obsoleteZones);
          const after = await readFloor(tx, scope);
          await this.audit.record(
            {
              ...scope,
              actorId,
              action: AUDIT_ACTIONS.FLOOR_PLAN_UPDATED,
              resourceType: 'floor_plan',
              resourceId: scope.branchId,
              before: { ...snapshot, version: plan.version },
              after,
            },
            {
              insert: async (row) => {
                await tx.auditLog.create({ data: row });
              },
            },
          );
          return { ...after, archivedTableIds };
        },
        { timeout: FLOOR_WRITE_TIMEOUT_MS },
      ),
      'A floor zone or table already exists',
    );
  }

  private async checkReservedCodes(
    tx: Prisma.TransactionClient,
    scope: FloorBranch,
    plan: FloorPlan,
  ): Promise<void> {
    const activeIds = plan.zones.flatMap((zone) =>
      zone.tables.flatMap(({ id }) => (id ? [id] : [])),
    );
    const retired = await tx.posTable.findMany({
      where: { ...scope, isActive: false, id: { notIn: activeIds } },
      select: { code: true },
    });
    const reserved = new Set(retired.map(({ code }) => code.toUpperCase()));
    const taken = plan.zones.flatMap((zone) => zone.tables).find(({ code }) => reserved.has(code));
    if (taken) {
      throw conflict('A table with this code already exists in the branch', {
        reason: FLOOR_PLAN_CONFLICTS.codeTaken,
        code: taken.code,
      });
    }
  }
}
