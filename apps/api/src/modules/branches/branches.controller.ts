import { Controller, Get, Query } from '@nestjs/common';
import { cursorQuerySchema, type CursorQuery } from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, type AuthContext } from '@/modules/auth';

import { BranchesService, type BranchPage } from './branches.service';

@Controller('branches')
export class BranchesController {
  constructor(private readonly branches: BranchesService) {}

  /** Any signed-in user: the list is limited to the branches their grants reach. */
  @Get()
  list(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(cursorQuerySchema)) query: CursorQuery,
  ): Promise<BranchPage> {
    return this.branches.list(auth, query);
  }
}
