import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  loginRequestSchema,
  refreshRequestSchema,
  type AuthUser,
  type LoginRequest,
  type LoginResponse,
  type RefreshRequest,
  type RefreshResponse,
} from '@shopflow/contracts';

import { RequestId } from '@/common/http/request-id.decorator';
import { RateLimit } from '@/common/rate-limit';
import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';

import { CurrentUser, Public } from './auth.decorators';
import { LOGIN_RATE_LIMITS, REFRESH_RATE_LIMITS } from './auth.rate-limits';
import { AuthService } from './auth.service';
import { type AuthContext } from './auth.types';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @RateLimit(...LOGIN_RATE_LIMITS)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(
    @Body(new ZodValidationPipe(loginRequestSchema)) body: LoginRequest,
    @RequestId() requestId: string | undefined,
  ): Promise<LoginResponse> {
    return this.auth.login(body, { requestId });
  }

  @Public()
  @RateLimit(...REFRESH_RATE_LIMITS)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(
    @Body(new ZodValidationPipe(refreshRequestSchema)) body: RefreshRequest,
    @RequestId() requestId: string | undefined,
  ): Promise<RefreshResponse> {
    return this.auth.refresh(body, { requestId });
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Body(new ZodValidationPipe(refreshRequestSchema)) body: RefreshRequest): Promise<void> {
    return this.auth.logout(body);
  }

  @Get('me')
  me(@CurrentUser() user: AuthContext): AuthUser {
    return this.auth.profile(user);
  }
}
