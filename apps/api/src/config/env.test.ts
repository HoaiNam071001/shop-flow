import { describe, expect, it } from 'vitest';

import { InvalidEnvError, loadEnv } from './env';

const valid = {
  DATABASE_URL: 'postgresql://shopflow:shopflow@localhost:5432/shopflow',
  REDIS_URL: 'redis://localhost:6379',
};

function captureError(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('loadEnv', () => {
  it('applies defaults', () => {
    const env = loadEnv(valid);
    expect(env.API_PORT).toBe(3000);
    expect(env.NODE_ENV).toBe('development');
  });

  it('coerces the port from a string', () => {
    expect(loadEnv({ ...valid, API_PORT: '4000' }).API_PORT).toBe(4000);
  });

  it('lists every missing variable', () => {
    const error = captureError(() => loadEnv({}));
    expect(error).toBeInstanceOf(InvalidEnvError);
    const issues = error instanceof InvalidEnvError ? error.issues.join(' ') : '';
    expect(issues).toContain('DATABASE_URL');
    expect(issues).toContain('REDIS_URL');
  });
});
