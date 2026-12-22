import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  type BankAccountInput,
  type PaymentMethodInput,
  type PaymentMethodKind,
  type PaymentRounding,
  type PaymentSetup,
} from '@shopflow/contracts';

import { assertOrganizationWide, branchScopeFor, type AuthContext } from '@/modules/auth';

import { createAccount, deleteAccount, updateAccount } from './account-writes';
import {
  arrangeMethods,
  configureMethod,
  setMethodEnabled,
  setRounding,
  type MethodTarget,
} from './method-writes';
import { PaymentSetupRepository, type PaymentStep } from './payment-setup.repository';

/**
 * A53: payment methods per branch, receiving accounts and rounding. Anyone who takes payments
 * reads the setup of their branches; only an organization-wide config manager changes it.
 */
@Injectable()
export class PaymentSetupService {
  constructor(private readonly repository: PaymentSetupRepository) {}

  get(auth: AuthContext): Promise<PaymentSetup> {
    return this.repository.get(auth.organizationId, branchScopeFor(auth, PERMISSIONS.PAYMENT_TAKE));
  }

  setRounding(auth: AuthContext, rounding: PaymentRounding): Promise<PaymentSetup> {
    return this.manage(auth, (write, before) => setRounding(write, before, rounding));
  }

  setMethodEnabled(
    auth: AuthContext,
    target: MethodTarget,
    enabled: boolean,
  ): Promise<PaymentSetup> {
    return this.manage(auth, (write, before) => setMethodEnabled(write, before, target, enabled));
  }

  configureMethod(
    auth: AuthContext,
    target: MethodTarget,
    input: PaymentMethodInput,
  ): Promise<PaymentSetup> {
    return this.manage(auth, (write, before) => configureMethod(write, before, target, input));
  }

  arrangeMethods(
    auth: AuthContext,
    branchId: string,
    kinds: PaymentMethodKind[],
  ): Promise<PaymentSetup> {
    return this.manage(auth, (write, before) => arrangeMethods(write, before, branchId, kinds));
  }

  createAccount(auth: AuthContext, input: BankAccountInput): Promise<PaymentSetup> {
    return this.manage(auth, (write, before) => createAccount(write, before, input));
  }

  updateAccount(auth: AuthContext, id: string, input: BankAccountInput): Promise<PaymentSetup> {
    return this.manage(auth, (write, before) => updateAccount(write, before, id, input));
  }

  deleteAccount(auth: AuthContext, id: string): Promise<PaymentSetup> {
    return this.manage(auth, (write, before) => deleteAccount(write, before, id));
  }

  private manage(auth: AuthContext, step: PaymentStep): Promise<PaymentSetup> {
    assertOrganizationWide(auth, PERMISSIONS.CONFIG_MANAGE);
    return this.repository.write(auth.organizationId, auth.userId, step);
  }
}
