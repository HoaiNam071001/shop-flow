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
  bankAccountInputSchema,
  type BankAccountInput,
  type PaymentSetup,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { PaymentSetupService } from './payment-setup.service';

const uuid = new ParseUUIDPipe({ version: '7' });
const body = new ZodValidationPipe(bankAccountInputSchema);

/** A53 receiving accounts of the organization. Writes answer the whole payment setup. */
@Controller('bank-accounts')
export class BankAccountsController {
  constructor(private readonly setup: PaymentSetupService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission(PERMISSIONS.CONFIG_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Body(body) input: BankAccountInput,
  ): Promise<PaymentSetup> {
    return this.setup.createAccount(auth, input);
  }

  @Put(':id')
  @RequirePermission(PERMISSIONS.CONFIG_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(body) input: BankAccountInput,
  ): Promise<PaymentSetup> {
    return this.setup.updateAccount(auth, id, input);
  }

  @Delete(':id')
  @RequirePermission(PERMISSIONS.CONFIG_MANAGE)
  remove(@CurrentUser() auth: AuthContext, @Param('id', uuid) id: string): Promise<PaymentSetup> {
    return this.setup.deleteAccount(auth, id);
  }
}
