import { type CreateTable, type PosTable, type UpdateTable } from '@shopflow/contracts';

/** Tables of one organization. A duplicate code in a branch throws `AppError(CONFLICT)`. */
export abstract class TableStore {
  abstract branchExists(organizationId: string, branchId: string): Promise<boolean>;
  abstract list(
    organizationId: string,
    branchId: string,
    page: { after?: string; take: number },
  ): Promise<PosTable[]>;
  abstract create(organizationId: string, branchId: string, input: CreateTable): Promise<PosTable>;
  abstract update(
    organizationId: string,
    branchId: string,
    id: string,
    input: UpdateTable,
  ): Promise<PosTable | null>;
}
