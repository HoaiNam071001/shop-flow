import { type CreateStation, type Station, type UpdateStation } from '@shopflow/contracts';

/**
 * Stations of one organization. A second default station of a branch, or a category already
 * routed to another station of the branch, throws `AppError(CONFLICT)`; a category of another
 * organization throws `AppError(VALIDATION_FAILED)`.
 */
export abstract class StationStore {
  abstract branchExists(organizationId: string, branchId: string): Promise<boolean>;
  abstract list(
    organizationId: string,
    branchId: string,
    page: { after?: string; take: number },
  ): Promise<Station[]>;
  abstract create(organizationId: string, branchId: string, input: CreateStation): Promise<Station>;
  abstract update(
    organizationId: string,
    branchId: string,
    id: string,
    input: UpdateStation,
  ): Promise<Station | null>;
}

/** Which station a variant's lines go to at a branch: its category's (nearest ancestor), else the default. */
export abstract class StationRouter {
  abstract route(
    organizationId: string,
    branchId: string,
    variantIds: readonly string[],
  ): Promise<Map<string, string | null>>;
}
