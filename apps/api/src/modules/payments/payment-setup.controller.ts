import { Body, Controller, Get, Put } from '@nestjs/common';
import {
  PERMISSIONS,
  paymentRoundingSchema,
  type PaymentRounding,
  type PaymentSetup,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { PaymentSetupService } from './payment-setup.service';

/** A53: the payment setup the caller may see, and the organization-wide rounding. */
@Controller('payment-setup')
export class PaymentSetupController {
  constructor(private readonly setup: PaymentSetupService) {}

  @Get()
  @RequirePermission(PERMISSIONS.PAYMENT_TAKE)
  get(@CurrentUser() auth: AuthContext): Promise<PaymentSetup> {
    return this.setup.get(auth);
  }

  @Put('rounding')
  @RequirePermission(PERMISSIONS.CONFIG_MANAGE)
  setRounding(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(paymentRoundingSchema)) body: PaymentRounding,
  ): Promise<PaymentSetup> {
    return this.setup.setRounding(auth, body);
  }
}
