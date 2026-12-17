export { AuthModule } from './auth.module';
export { CurrentUser, Public, RequirePermission } from './auth.decorators';
export { branchScopeFor, hasPermission, isBranchInScope } from './access-control';
export { PasswordService } from './password.service';
export type { AuthContext, BranchScope, Grant } from './auth.types';
