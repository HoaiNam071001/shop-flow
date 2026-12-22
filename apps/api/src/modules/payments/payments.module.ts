import { Module } from '@nestjs/common';

import { AuditModule } from '@/modules/audit';
import { PrismaModule } from '@/prisma/prisma.module';

import { BankAccountsController } from './bank-accounts.controller';
import { PaymentMethodsController } from './payment-methods.controller';
import { PaymentSetupController } from './payment-setup.controller';
import { PaymentSetupRepository } from './payment-setup.repository';
import { PaymentSetupService } from './payment-setup.service';

/** Payments: method setup, receiving accounts and rounding (A53). Taking payments joins later. */
@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [PaymentSetupController, PaymentMethodsController, BankAccountsController],
  providers: [PaymentSetupRepository, PaymentSetupService],
})
export class PaymentsModule {}
