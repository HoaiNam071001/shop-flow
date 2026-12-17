import { type Server } from 'node:http';

import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';

import { DatabaseHealth } from './database-health';
import { HealthController } from './health.controller';

class FakeDatabaseHealth extends DatabaseHealth {
  constructor(private readonly up: boolean) {
    super();
  }

  isUp(): Promise<boolean> {
    return Promise.resolve(this.up);
  }
}

let app: INestApplication | undefined;

async function start(databaseUp: boolean): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    controllers: [HealthController],
    providers: [{ provide: DatabaseHealth, useValue: new FakeDatabaseHealth(databaseUp) }],
  }).compile();
  app = moduleRef.createNestApplication();
  await app.init();
  return app;
}

function httpServer(nest: INestApplication): Server {
  return nest.getHttpServer() as Server;
}

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('GET /health', () => {
  it('reports the process is alive without checking dependencies', async () => {
    const server = httpServer(await start(false));
    const response = await request(server).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});

describe('GET /health/ready', () => {
  it('returns 200 when the database is up', async () => {
    const response = await request(httpServer(await start(true))).get('/health/ready');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', checks: { database: 'up' } });
  });

  it('returns 503 when the database is down', async () => {
    const response = await request(httpServer(await start(false))).get('/health/ready');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'degraded', checks: { database: 'down' } });
  });
});
