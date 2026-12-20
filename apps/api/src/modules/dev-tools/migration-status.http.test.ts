import { Server } from 'node:http';

import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppModule } from '@/app.module';
import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import { API_PREFIX, HTTP_PATHS_WITHOUT_PREFIX } from '@/config/constants';
import * as config from '@/config/env';
import { get } from '@/modules/dev-tools/testing/http-request';
import { PrismaService } from '@/prisma/prisma.service';

import * as directory from './migration-directory';
import { migrationStatusSchema } from './migration-status.schema';
import { MigrationStore, type MigrationAttempt } from './migration-store';

import { DevToolsModule } from './index';

const PAGE = '/api/v1/dev/migrations';
const JSON_PAGE = '/api/v1/dev/migrations.json';
const BROKEN_CONNECTION = 'private-connection-detail';
const FIRST_MIGRATION = '20261217000000_init';

class FakeMigrationStore extends MigrationStore {
  readonly listAttempts = vi.fn<() => Promise<MigrationAttempt[]>>().mockResolvedValue([]);
}

let app: INestApplication | undefined;

async function start(
  environment: config.Env['NODE_ENV'],
  store: MigrationStore,
  forceDevTools = false,
): Promise<Server> {
  vi.spyOn(config, 'getEnv').mockReturnValue(
    config.loadEnv({
      NODE_ENV: environment,
      DATABASE_URL: 'postgresql://fake.invalid/shopflow',
      REDIS_URL: 'redis://fake.invalid',
      JWT_ACCESS_SECRET: 'unused-placeholder-for-the-http-test',
      LOG_LEVEL: 'fatal',
    }),
  );
  const imports = [AppModule.forRoot(), ...(forceDevTools ? [DevToolsModule] : [])];
  const moduleRef = await Test.createTestingModule({ imports })
    .overrideProvider(MigrationStore)
    .useValue(store)
    .overrideProvider(PrismaService)
    .useValue({})
    .compile();
  app = moduleRef.createNestApplication();
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix(API_PREFIX, { exclude: HTTP_PATHS_WITHOUT_PREFIX });
  await app.init();
  const server: unknown = app.getHttpServer();
  if (!(server instanceof Server)) {
    throw new Error('Expected the Nest HTTP server');
  }
  return server;
}

afterEach(async () => {
  await app?.close();
  app = undefined;
  vi.restoreAllMocks();
});

describe('dev migration routes', () => {
  it('serves public HTML and schema-valid JSON in development', async () => {
    const store = new FakeMigrationStore();
    const server = await start('development', store);
    const html = await get(server, PAGE);
    const json = await get(server, JSON_PAGE);

    expect(html.status).toBe(200);
    expect(html.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(html.headers['cache-control']).toBe('no-store');
    expect(html.text).toContain('Trạng thái migration');
    expect(html.text).toContain(FIRST_MIGRATION);
    expect(json.status).toBe(200);
    const response = migrationStatusSchema.parse(JSON.parse(json.text));
    expect(response.status).toBe('pending');
    expect(response.pending).toContain(FIRST_MIGRATION);
    expect(response.migrations).toContainEqual({
      name: FIRST_MIGRATION,
      state: 'pending',
      appliedAt: null,
    });
  });

  it.each(['production', 'test'] as const)(
    'keeps the module and routes absent in %s',
    async (env) => {
      const store = new FakeMigrationStore();
      const server = await start(env, store);

      expect(() => app?.select(DevToolsModule)).toThrow();
      expect((await get(server, PAGE)).status).toBe(404);
      expect((await get(server, JSON_PAGE)).status).toBe(404);
      expect(store.listAttempts).not.toHaveBeenCalled();
    },
  );

  it('returns 404 before reading migrations if the module was imported outside development', async () => {
    const store = new FakeMigrationStore();
    const server = await start('production', store, true);

    expect((await get(server, PAGE)).status).toBe(404);
    expect((await get(server, JSON_PAGE)).status).toBe(404);
    expect(store.listAttempts).not.toHaveBeenCalled();
  });

  it('returns a problem when the migration directory is missing', async () => {
    const store = new FakeMigrationStore();
    const message = 'Không tìm thấy thư mục migration trong code';
    vi.spyOn(directory, 'readMigrationDirectory').mockResolvedValue({ message });
    const server = await start('development', store);
    const json = await get(server, JSON_PAGE);

    expect(json.status).toBe(200);
    expect(migrationStatusSchema.parse(JSON.parse(json.text))).toEqual({
      status: 'problem',
      pending: [],
      migrations: [],
      message,
    });
    expect(store.listAttempts).not.toHaveBeenCalled();
  });

  it('reports an unavailable database without exposing the connection error', async () => {
    const store = new FakeMigrationStore();
    store.listAttempts.mockRejectedValue(new Error(BROKEN_CONNECTION));
    const server = await start('development', store);
    const html = await get(server, PAGE);
    const json = await get(server, JSON_PAGE);

    expect(html.status).toBe(200);
    expect(html.text).toContain('Không kết nối được database');
    expect(html.text).not.toContain(BROKEN_CONNECTION);
    expect(json.status).toBe(200);
    expect(migrationStatusSchema.parse(JSON.parse(json.text))).toEqual({
      status: 'problem',
      pending: [],
      migrations: [],
      message: 'Không kết nối được database',
    });
  });
});
