import { Controller, Get, Header, NotFoundException } from '@nestjs/common';

import { DEVELOPMENT_ENV } from '@/config/constants';
import { getEnv } from '@/config/env';
import { Public } from '@/modules/auth';

import {
  DEV_TOOLS_ROUTE,
  MIGRATIONS_JSON_ROUTE,
  MIGRATIONS_ROUTE,
} from './migration-status.constants';
import { renderMigrationStatus } from './migration-status.html';
import { type MigrationStatusResponse } from './migration-status.schema';
import { MigrationStatusService } from './migration-status.service';

const CACHE_CONTROL = 'Cache-Control';
const NO_STORE = 'no-store';

function requireDevelopment(): void {
  if (getEnv().NODE_ENV !== DEVELOPMENT_ENV) {
    throw new NotFoundException();
  }
}

@Public()
@Controller(DEV_TOOLS_ROUTE)
export class MigrationStatusController {
  constructor(private readonly migrations: MigrationStatusService) {}

  @Get(MIGRATIONS_ROUTE)
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header(CACHE_CONTROL, NO_STORE)
  async page(): Promise<string> {
    requireDevelopment();
    return renderMigrationStatus(await this.migrations.status());
  }

  @Get(MIGRATIONS_JSON_ROUTE)
  @Header(CACHE_CONTROL, NO_STORE)
  async json(): Promise<MigrationStatusResponse> {
    requireDevelopment();
    return (await this.migrations.status()).response;
  }
}
