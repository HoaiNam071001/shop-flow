export { AuthModule } from './auth.module';
export { CurrentUser, Public, RequirePermission } from './auth.decorators';
export {
  assertOrganizationWide,
  branchScopeFor,
  hasPermission,
  isBranchInScope,
  isOrganizationWide,
} from './access-control';
export { PasswordService } from './password.service';
export type { AuthContext, BranchScope, Grant } from './auth.types';
