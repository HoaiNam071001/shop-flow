import { Body, Controller, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import {
  PERMISSIONS,
  paymentMethodEnabledSchema,
  paymentMethodInputSchema,
  paymentMethodKindSchema,
  paymentMethodOrderSchema,
  type PaymentMethodEnabled,
  type PaymentMethodInput,
  type PaymentMethodKind,
  type PaymentMethodOrder,
  type PaymentSetup,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { PaymentSetupService } from './payment-setup.service';

const uuid = new ParseUUIDPipe({ version: '7' });
const kindPipe = new ZodValidationPipe(paymentMethodKindSchema);

/** A53 methods of one branch. Read through `GET payment-setup`; writes answer the whole setup. */
@Controller('branches/:branchId/payment-methods')
export class PaymentMethodsController {
  constructor(private readonly setup: PaymentSetupService) {}

  @Put('order')
  @RequirePermission(PERMISSIONS.CONFIG_MANAGE)
  arrange(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Body(new ZodValidationPipe(paymentMethodOrderSchema)) body: PaymentMethodOrder,
  ): Promise<PaymentSetup> {
    return this.setup.arrangeMethods(auth, branchId, body.kinds);
  }

  @Put(':kind/enabled')
  @RequirePermission(PERMISSIONS.CONFIG_MANAGE)
  setEnabled(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Param('kind', kindPipe) kind: PaymentMethodKind,
    @Body(new ZodValidationPipe(paymentMethodEnabledSchema)) body: PaymentMethodEnabled,
  ): Promise<PaymentSetup> {
    return this.setup.setMethodEnabled(auth, { branchId, kind }, body.enabled);
  }

  @Put(':kind')
  @RequirePermission(PERMISSIONS.CONFIG_MANAGE)
  configure(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Param('kind', kindPipe) kind: PaymentMethodKind,
    @Body(new ZodValidationPipe(paymentMethodInputSchema)) body: PaymentMethodInput,
  ): Promise<PaymentSetup> {
    return this.setup.configureMethod(auth, { branchId, kind }, body);
  }
}
