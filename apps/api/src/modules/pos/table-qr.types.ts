import { type TableQr } from '@shopflow/contracts';

/** QR tokens and the QR switch of one branch. Rows are scoped to the organization. */
export abstract class TableQrStore {
  /** Null when the branch does not exist in the organization. */
  abstract isEnabled(organizationId: string, branchId: string): Promise<boolean | null>;
  abstract setEnabled(organizationId: string, branchId: string, enabled: boolean): Promise<void>;
  /** Active tables of the branch in id order. */
  abstract list(
    organizationId: string,
    branchId: string,
    page: { after?: string; take: number },
  ): Promise<TableQr[]>;
  /** Stores the token (replacing any old one). Returns the previous state, or null if no table. */
  abstract issue(
    organizationId: string,
    branchId: string,
    id: string,
    token: string,
  ): Promise<{ hadToken: boolean } | null>;
}
