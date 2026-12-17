import { HttpStatus } from '@nestjs/common';
import {
  ERROR_CODES,
  isOrderOpen,
  type CreateTable,
  type PosTable,
  type UpdateTable,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { TableStore } from '@/modules/pos/tables.types';

import { type MemoryOrderStore } from './memory-order-store';
import { type PosWorld } from './pos-world';

export class MemoryTableStore extends TableStore {
  constructor(
    private readonly world: PosWorld,
    private readonly orders: MemoryOrderStore,
  ) {
    super();
  }

  branchExists(organizationId: string, branchId: string): Promise<boolean> {
    return Promise.resolve(this.world.organizationOf(branchId) === organizationId);
  }

  list(
    organizationId: string,
    branchId: string,
    page: { after?: string; take: number },
  ): Promise<PosTable[]> {
    const rows = this.world.tables
      .filter(
        (t) =>
          t.organizationId === organizationId &&
          t.branchId === branchId &&
          (page.after === undefined || t.id > page.after),
      )
      .sort((a, b) => a.id.localeCompare(b.id))
      .slice(0, page.take);
    return Promise.resolve(rows.map((row) => this.view(row)));
  }

  create(organizationId: string, branchId: string, input: CreateTable): Promise<PosTable> {
    this.assertCodeFree(branchId, input.code);
    const row = {
      ...input,
      id: this.world.nextId(),
      organizationId,
      branchId,
      isActive: true,
      openOrderId: null,
    };
    this.world.tables.push(row);
    return Promise.resolve(this.view(row));
  }

  update(
    organizationId: string,
    branchId: string,
    id: string,
    input: UpdateTable,
  ): Promise<PosTable | null> {
    const row = this.world.tables.find(
      (t) => t.id === id && t.organizationId === organizationId && t.branchId === branchId,
    );
    if (!row) {
      return Promise.resolve(null);
    }
    if (input.code !== undefined && input.code !== row.code) {
      this.assertCodeFree(branchId, input.code);
    }
    Object.assign(row, input);
    return Promise.resolve(this.view(row));
  }

  private assertCodeFree(branchId: string, code: string): void {
    if (this.world.tables.some((t) => t.branchId === branchId && t.code === code)) {
      throw new AppError(ERROR_CODES.CONFLICT, 'Duplicate table code', {
        status: HttpStatus.CONFLICT,
      });
    }
  }

  private view({
    organizationId: _organizationId,
    ...table
  }: PosTable & { organizationId: string }): PosTable {
    const open = this.orders.orders.find((o) => o.tableId === table.id && isOrderOpen(o.status));
    return { ...table, openOrderId: open?.id ?? null };
  }
}
