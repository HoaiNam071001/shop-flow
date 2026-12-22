import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import {
  PERMISSIONS,
  printerInputSchema,
  type KitchenSetup,
  type PrinterInput,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { KitchenSetupService } from './kitchen-setup.service';

const uuid = new ParseUUIDPipe({ version: '7' });

/** A52 printers of a branch. Read through `GET kitchen-setup`; writes answer the whole setup. */
@Controller('branches/:branchId/printers')
export class PrintersController {
  constructor(private readonly setup: KitchenSetupService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Body(new ZodValidationPipe(printerInputSchema)) body: PrinterInput,
  ): Promise<KitchenSetup> {
    return this.setup.createPrinter(auth, branchId, body);
  }

  @Put(':id')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(printerInputSchema)) body: PrinterInput,
  ): Promise<KitchenSetup> {
    return this.setup.updatePrinter(auth, { branchId, id }, body);
  }

  @Delete(':id')
  @RequirePermission(PERMISSIONS.BRANCH_MANAGE)
  remove(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Param('id', uuid) id: string,
  ): Promise<KitchenSetup> {
    return this.setup.deletePrinter(auth, { branchId, id });
  }
}
