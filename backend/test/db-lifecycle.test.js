import { EventEmitter } from 'node:events';
import { expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { createMongoConnection } from '../src/db/mongoose.js';
import { createLogger } from '../src/utils/logger.js';

vi.mock('mongoose', () => ({ default: { connect: vi.fn() } }));

const config = {
  MONGODB_URI: 'SENTINEL_TEST_URI',
  MONGODB_MAX_POOL_SIZE: 5,
  MONGODB_MIN_POOL_SIZE: 1,
  MONGODB_SERVER_SELECTION_TIMEOUT_MS: 20,
  MONGODB_CONNECT_TIMEOUT_MS: 50,
};

function setup(readyState = 1) {
  const lines = [];
  const logger = createLogger({ stream: { write: line => lines.push(line) } });
  const ping = vi.fn().mockResolvedValue({ ok: 1 });
  const connection = Object.assign(new EventEmitter(), { readyState, db: { admin: () => ({ ping }) } });
  const driver = { connection, connect: vi.fn(), disconnect: vi.fn().mockResolvedValue() };
  const db = createMongoConnection({ config, logger, mongooseLib: driver });
  return { db, driver, connection, ping, lines };
}

it('connects only on demand and maps bounded configuration without logging it', async () => {
  const { db, driver, lines } = setup();
  expect(mongoose.connect).not.toHaveBeenCalled();
  expect(driver.connect).not.toHaveBeenCalled();
  await db.connect();
  expect(driver.connect).toHaveBeenCalledExactlyOnceWith(config.MONGODB_URI, {
    maxPoolSize: 5, minPoolSize: 1, serverSelectionTimeoutMS: 20, connectTimeoutMS: 50,
  });
  expect(lines.join('')).not.toContain('SENTINEL');
});

it('records one sanitized event per emission across reconnects', async () => {
  const { db, connection, lines } = setup();
  await db.connect();
  await db.disconnect();
  await db.connect();
  const events = ['connected', 'disconnected', 'reconnected', 'error'];
  const error = Object.assign(new Error(config.MONGODB_URI), { code: 'E_DB' });
  for (const event of events) connection.emit(event, error);
  expect(lines.join('')).not.toMatch(/SENTINEL|stack/);
  const records = lines.map(line => JSON.parse(line));
  expect(records.map(record => record.event)).toEqual(events);
  expect(records.at(-1)).toMatchObject({ component: 'db', errorName: 'Error', errorCode: 'E_DB' });
});

it.each([0, 2])('skips ping in state %i', async state => {
  const { db, ping } = setup(state);
  expect(db.isReady()).toBe(false);
  expect(await db.checkReadiness()).toBe(false);
  expect(ping).not.toHaveBeenCalled();
});

it('requires a successful ping and hides failure details', async () => {
  const { db, ping, lines } = setup();
  expect(db.isReady()).toBe(true);
  expect(await db.checkReadiness()).toBe(true);
  ping.mockRejectedValueOnce(new Error('SENTINEL'));
  expect(await db.checkReadiness()).toBe(false);
  expect(JSON.parse(lines[0]).event).toBe('readiness_failed');
  expect(lines.join('')).not.toContain('SENTINEL');
});

it('bounds a stalled ping by the configured selection timeout', async () => {
  vi.useFakeTimers();
  try {
    const { db, ping } = setup();
    ping.mockReturnValue(new Promise(() => {}));
    const result = db.checkReadiness();
    await vi.advanceTimersByTimeAsync(20);
    expect(await result).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

it('disconnects once for repeated shutdown calls', async () => {
  const { db, driver } = setup();
  await db.connect();
  await db.disconnect();
  await db.disconnect();
  expect(driver.disconnect).toHaveBeenCalledTimes(1);
});
