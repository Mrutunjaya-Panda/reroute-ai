import { describe, expect, it } from 'vitest';

import { loadConfig } from '../src/config/index.js';

const SYNTHETIC_MONGODB_URI = 'mongodb://127.0.0.1:27017/reroute_test';

function expectConfigError(env, variable) {
  let thrown;
  try {
    loadConfig(env);
  } catch (error) {
    thrown = error;
  }

  expect(thrown).toBeInstanceOf(Error);
  expect(thrown.message).toMatch(/^Invalid configuration:/);
  expect(thrown.message).toContain(`${variable}: `);
  return thrown;
}

describe('loadConfig', () => {
  it('applies all documented Phase 1 defaults when only MONGODB_URI is supplied', () => {
    const config = loadConfig({ MONGODB_URI: SYNTHETIC_MONGODB_URI });

    expect(config).toEqual({
      NODE_ENV: 'development',
      PORT: 5000,
      HOST: '0.0.0.0',
      MONGODB_URI: SYNTHETIC_MONGODB_URI,
      MONGODB_MAX_POOL_SIZE: 10,
      MONGODB_MIN_POOL_SIZE: 0,
      MONGODB_SERVER_SELECTION_TIMEOUT_MS: 5000,
      MONGODB_CONNECT_TIMEOUT_MS: 5000,
      LOG_LEVEL: 'info',
      TRUST_PROXY_HOPS: 1,
      EVAL_ROUTES_ENABLED: false,
      EVAL_TURN_BUDGET_MS: 25000,
    });
    expect(Object.keys(config)).toHaveLength(12);
  });

  it('returns a frozen config object', () => {
    const config = loadConfig({ MONGODB_URI: SYNTHETIC_MONGODB_URI });

    expect(Object.isFrozen(config)).toBe(true);
    expect(() => {
      config.PORT = 65535;
    }).toThrow(TypeError);
  });

  it('accepts explicit valid overrides, trimming strings and parsing base-10 integers', () => {
    const config = loadConfig({
      NODE_ENV: 'production',
      PORT: '8080',
      HOST: '  127.0.0.1  ',
      MONGODB_URI: '  mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST/DATABASE  ',
      MONGODB_MAX_POOL_SIZE: '20',
      MONGODB_MIN_POOL_SIZE: '20',
      MONGODB_SERVER_SELECTION_TIMEOUT_MS: '8000',
      MONGODB_CONNECT_TIMEOUT_MS: '7000',
      LOG_LEVEL: 'warn',
      TRUST_PROXY_HOPS: '0',
    });

    expect(config).toEqual({
      NODE_ENV: 'production',
      PORT: 8080,
      HOST: '127.0.0.1',
      MONGODB_URI: 'mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST/DATABASE',
      MONGODB_MAX_POOL_SIZE: 20,
      MONGODB_MIN_POOL_SIZE: 20,
      MONGODB_SERVER_SELECTION_TIMEOUT_MS: 8000,
      MONGODB_CONNECT_TIMEOUT_MS: 7000,
      LOG_LEVEL: 'warn',
      TRUST_PROXY_HOPS: 0,
      EVAL_ROUTES_ENABLED: false,
      EVAL_TURN_BUDGET_MS: 25000,
    });
  });

  it('ignores unrelated environment keys and never returns them', () => {
    const unusedSecret = 'SYNTHETIC_UNUSED_VALUE_4a1d';
    const config = loadConfig({
      MONGODB_URI: SYNTHETIC_MONGODB_URI,
      GEMINI_API_KEY: unusedSecret,
      GEMINI_MODEL: 'synthetic-model',
      TMS_API_KEY: unusedSecret,
    });

    expect(Object.keys(config)).toHaveLength(12);
    expect(JSON.stringify(config)).not.toContain(unusedSecret);
    expect(config).not.toHaveProperty('GEMINI_API_KEY');
    expect(config).not.toHaveProperty('TMS_API_KEY');
    expect(config.gemini.enabled).toBe(true);
    expect(config.gemini.apiKey).toBe(unusedSecret);
    expect(Object.keys(config.gemini)).not.toContain('apiKey');
  });

  it('rejects a missing MONGODB_URI', () => {
    const thrown = expectConfigError({}, 'MONGODB_URI');
    expect(thrown.message).toMatch(/MONGODB_URI: is required/);
  });

  it('rejects a malformed MONGODB_URI scheme', () => {
    const thrown = expectConfigError(
      { MONGODB_URI: 'postgres://USERNAME:PASSWORD@CLUSTER_HOST/DATABASE' },
      'MONGODB_URI'
    );
    expect(thrown.message).toContain('must start with mongodb:// or mongodb+srv://');
  });

  it('rejects a scheme-only MONGODB_URI without a host', () => {
    expectConfigError({ MONGODB_URI: 'mongodb://' }, 'MONGODB_URI');
    expectConfigError({ MONGODB_URI: 'mongodb+srv://   ' }, 'MONGODB_URI');
  });

  it('rejects empty or whitespace-only MONGODB_URI and HOST values', () => {
    expectConfigError({ MONGODB_URI: '   ' }, 'MONGODB_URI');
    expectConfigError({ MONGODB_URI: SYNTHETIC_MONGODB_URI, HOST: '   ' }, 'HOST');
  });

  it('never echoes a secret-like invalid MONGODB_URI or its credentials in the error', () => {
    const sentinel = 'SYNTHETIC_SECRET_SENTINEL_9f3c';
    const invalidUri = `http://sentinel-user:${sentinel}@sentinel.invalid/db`;

    const thrown = expectConfigError({ MONGODB_URI: invalidUri }, 'MONGODB_URI');

    expect(thrown.message).not.toContain(invalidUri);
    expect(thrown.message).not.toContain(sentinel);
    expect(thrown.message).not.toContain('sentinel-user');
    expect(thrown.message).not.toContain('sentinel.invalid');
    expect(thrown.cause).toBeUndefined();
  });

  it.each([
    ['PORT', '0'],
    ['PORT', '-1'],
    ['PORT', '65536'],
    ['PORT', '5000.5'],
    ['PORT', '5e3'],
    ['PORT', 'abc'],
    ['MONGODB_MAX_POOL_SIZE', '0'],
    ['MONGODB_SERVER_SELECTION_TIMEOUT_MS', '0'],
    ['MONGODB_SERVER_SELECTION_TIMEOUT_MS', '1.5'],
    ['MONGODB_CONNECT_TIMEOUT_MS', '0'],
    ['MONGODB_CONNECT_TIMEOUT_MS', '1e3'],
    ['MONGODB_MIN_POOL_SIZE', '-1'],
    ['TRUST_PROXY_HOPS', '-1'],
  ])('rejects %s=%j as out of bounds or malformed', (variable, value) => {
    expectConfigError({ MONGODB_URI: SYNTHETIC_MONGODB_URI, [variable]: value }, variable);
  });

  it.each(['MONGODB_MIN_POOL_SIZE', 'TRUST_PROXY_HOPS'])(
    'rejects empty and whitespace-only %s instead of coercing them to 0',
    (variable) => {
      for (const rawValue of ['', '   ']) {
        expectConfigError(
          { MONGODB_URI: SYNTHETIC_MONGODB_URI, [variable]: rawValue },
          variable
        );
      }
    }
  );

  it('rejects MONGODB_MIN_POOL_SIZE greater than MONGODB_MAX_POOL_SIZE', () => {
    const thrown = expectConfigError(
      {
        MONGODB_URI: SYNTHETIC_MONGODB_URI,
        MONGODB_MAX_POOL_SIZE: '5',
        MONGODB_MIN_POOL_SIZE: '6',
      },
      'MONGODB_MIN_POOL_SIZE'
    );
    expect(thrown.message).toContain('must be less than or equal to MONGODB_MAX_POOL_SIZE');
  });

  it.each([
    ['NODE_ENV', 'staging'],
    ['NODE_ENV', ''],
    ['LOG_LEVEL', 'verbose'],
    ['LOG_LEVEL', ''],
  ])('rejects invalid %s=%j', (variable, value) => {
    expectConfigError({ MONGODB_URI: SYNTHETIC_MONGODB_URI, [variable]: value }, variable);
  });
});
