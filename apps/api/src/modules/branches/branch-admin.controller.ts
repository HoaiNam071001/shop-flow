import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  PERMISSIONS,
  branchAdminQuerySchema,
  createBranchSchema,
  updateBranchSchema,
  type BranchAdminQuery,
  type BranchDetail,
  type CreateBranch,
  type UpdateBranch,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { BranchAdminService, type BranchDetailPage } from './branch-admin.service';

const uuid = new ParseUUIDPipe({ version: '7' });

/** A50 Chi nhánh. The service narrows each action to the caller's branches. */
@Controller('branches')
@RequirePermission(PERMISSIONS.BRANCH_MANAGE)
export class BranchAdminController {
  constructor(private readonly branches: BranchAdminService) {}

  @Get('manage')
  list(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(branchAdminQuerySchema)) query: BranchAdminQuery,
  ): Promise<BranchDetailPage> {
    return this.branches.list(auth, query);
  }

  @Post()
  create(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createBranchSchema)) input: CreateBranch,
  ): Promise<BranchDetail> {
    return this.branches.create(auth, input);
  }

  @Patch(':id')
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateBranchSchema)) input: UpdateBranch,
  ): Promise<BranchDetail> {
    return this.branches.update(auth, id, input);
  }

  @Post(':id/deactivate')
  @HttpCode(HttpStatus.OK)
  deactivate(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
  ): Promise<BranchDetail> {
    return this.branches.deactivate(auth, id);
  }

  @Post(':id/activate')
  @HttpCode(HttpStatus.OK)
  activate(@CurrentUser() auth: AuthContext, @Param('id', uuid) id: string): Promise<BranchDetail> {
    return this.branches.activate(auth, id);
  }
}
