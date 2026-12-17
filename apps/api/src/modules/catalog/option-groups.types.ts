import {
  type CreateOptionGroup,
  type OptionGroup,
  type OptionValue,
  type OptionValueInput,
  type UpdateOptionGroup,
  type UpdateOptionValue,
} from '@shopflow/contracts';

/** Option groups of one organization. Writes that hit a unique key throw `AppError(CONFLICT)`. */
export type OptionGroupStore = {
  list(organizationId: string, page: { after?: string; take: number }): Promise<OptionGroup[]>;
  /** The groups with these ids; ids that do not exist in the organization are simply missing. */
  findMany(organizationId: string, ids: readonly string[]): Promise<OptionGroup[]>;
  create(organizationId: string, input: CreateOptionGroup): Promise<OptionGroup>;
  update(organizationId: string, id: string, input: UpdateOptionGroup): Promise<OptionGroup | null>;
  addValue(
    organizationId: string,
    groupId: string,
    input: OptionValueInput,
  ): Promise<OptionValue | null>;
  updateValue(
    organizationId: string,
    groupId: string,
    valueId: string,
    input: UpdateOptionValue,
  ): Promise<OptionValue | null>;
};
