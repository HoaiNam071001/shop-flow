import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';

import { AuditModule } from '@/modules/audit';
import { PrismaModule } from '@/prisma/prisma.module';

import { AUTH_CONFIG, authConfigFromEnv } from './auth.config';
import { AuthController } from './auth.controller';
import { AuthRepository } from './auth.repository';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { PasswordService } from './password.service';
import { PermissionsGuard } from './permissions.guard';
import { SessionService } from './session.service';
import { TokenService } from './token.service';

@Module({
  imports: [JwtModule.register({}), PrismaModule, AuditModule],
  controllers: [AuthController],
  providers: [
    { provide: AUTH_CONFIG, useFactory: authConfigFromEnv },
    AuthRepository,
    PasswordService,
    TokenService,
    SessionService,
    AuthService,
    // Order matters: authenticate first, then check permissions.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
  exports: [PasswordService],
})
export class AuthModule {}
