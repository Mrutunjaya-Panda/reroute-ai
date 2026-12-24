import { EventEmitter } from 'node:events';
import { afterEach, expect, it, vi } from 'vitest';
import { startServer } from '../src/server.js';

afterEach(() => vi.useRealTimers());

function setup() {
  const env = { PORT: '6123', HOST: '0.0.0.0', NODE_ENV: 'test', MONGODB_URI: 'mongodb://synthetic.invalid' };
  const db = { connect: vi.fn(() => new Promise(() => {})), disconnect: vi.fn() };
  const server = new EventEmitter();
  server.close = vi.fn(done => done());
  const listen = vi.fn((port, host, callback) => {
    callback();
    return server;
  });
  const appFactory = vi.fn(() => ({ listen }));
  const processLike = new EventEmitter();
  processLike.exit = vi.fn();
  const logs = [];
  const loggerStream = { write: line => logs.push(JSON.parse(line)) };
  const start = () => startServer({
    env, loggerStream, processLike, appFactory, mongoFactory: () => db, shutdownTimeoutMs: 10,
  });
  return { start, env, db, server, listen, appFactory, processLike, logs };
}

it('rejects missing URI before constructing an app and omits environment values', async () => {
  const { env, start, appFactory, listen } = setup();
  delete env.MONGODB_URI;
  env.PORT = 'PRIVATE_SENTINEL';
  const result = start();
  await expect(result).rejects.toThrow(/MONGODB_URI/);
  await expect(result).rejects.not.toThrow(/PRIVATE_SENTINEL/);
  expect(appFactory).not.toHaveBeenCalled();
  expect(listen).not.toHaveBeenCalled();
});

it('binds before connecting and returns while Mongo is still pending', async () => {
  const { start, listen, db, logs } = setup();
  await start();
  expect(listen).toHaveBeenCalledWith(6123, '0.0.0.0', expect.any(Function));
  expect(listen).toHaveBeenCalledBefore(db.connect);
  expect(logs[0]).toMatchObject({ event: 'listening', port: 6123, host: '0.0.0.0', nodeEnv: 'test', nodeVersion: process.version });
});

it('drains HTTP before disconnecting once across repeated shutdown requests', async () => {
  vi.useFakeTimers();
  const { start, server, db, processLike } = setup();
  let finish;
  server.close.mockImplementation(done => { finish = done; });
  const { shutdown } = await start();
  processLike.emit('SIGTERM');
  processLike.emit('SIGINT');
  expect(db.disconnect).not.toHaveBeenCalled();
  finish();
  await shutdown();
  expect(server.close).toHaveBeenCalledTimes(1);
  expect(db.disconnect).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});

it('bounds stalled shutdown stages independently', async () => {
  vi.useFakeTimers();
  const { start, server, db, processLike } = setup();
  server.close.mockImplementation(() => {});
  db.disconnect.mockReturnValue(new Promise(() => {}));
  const { shutdown } = await start();
  const done = shutdown();
  await vi.advanceTimersByTimeAsync(20);
  await done;
  expect(db.disconnect).toHaveBeenCalledOnce();
  expect(processLike.exitCode).toBe(1);
});

it('keeps HTTP open and sanitizes a rejected connection', async () => {
  const { start, db, server, logs, processLike, env } = setup();
  db.connect.mockRejectedValue(new Error(`PRIVATE_SENTINEL ${env.MONGODB_URI}`));
  await start();
  expect(logs.at(-1).event).toBe('connect_failed');
  expect(JSON.stringify(logs)).not.toMatch(/PRIVATE_SENTINEL|synthetic.invalid/);
  expect(server.close).not.toHaveBeenCalled();
  expect(processLike.exit).not.toHaveBeenCalled();
});

it.each(['uncaughtException', 'unhandledRejection', 'error'])('exits safely on %s', async event => {
  const { start, processLike, server, logs } = setup();
  await start();
  const emitter = event === 'error' ? server : processLike;
  emitter.emit(event, new Error('PRIVATE_SENTINEL'));
  expect(processLike.exit).toHaveBeenCalledWith(1);
  expect(logs.at(-1).level).toBe('error');
  expect(JSON.stringify(logs)).not.toMatch(/PRIVATE_SENTINEL|stack/);
});
