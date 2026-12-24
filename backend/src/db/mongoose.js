import mongoose from 'mongoose';
import { errorMetadata } from '../utils/logger.js';

export function createMongoConnection({ config, logger, mongooseLib = mongoose }) {
  const { connection } = mongooseLib;
  const serverSelectionTimeoutMS = config.MONGODB_SERVER_SELECTION_TIMEOUT_MS;
  let disconnecting;

  for (const event of ['connected', 'disconnected', 'reconnected']) {
    connection.on(event, () => logger.info(event, { component: 'db', event }));
  }
  connection.on('error', err => logger.error('connection_error', {
    component: 'db', event: 'error', ...errorMetadata(err),
  }));

  async function connect() {
    disconnecting = undefined;
    await mongooseLib.connect(config.MONGODB_URI, {
      maxPoolSize: config.MONGODB_MAX_POOL_SIZE,
      minPoolSize: config.MONGODB_MIN_POOL_SIZE,
      serverSelectionTimeoutMS,
      connectTimeoutMS: config.MONGODB_CONNECT_TIMEOUT_MS,
    });
  }

  function disconnect() {
    disconnecting ??= Promise.resolve(mongooseLib.disconnect()).catch(err => {
      disconnecting = undefined;
      throw err;
    });
    return disconnecting;
  }

  function isReady() {
    return connection.readyState === 1;
  }

  async function checkReadiness() {
    if (!isReady()) return false;
    let timer;
    try {
      const admin = connection.db.admin();
      const timeout = new Promise(resolve => {
        timer = setTimeout(() => resolve(false), serverSelectionTimeoutMS);
      });
      const ping = Promise.resolve(admin.ping({ timeoutMS: serverSelectionTimeoutMS }))
        .then(result => result?.ok === 1 || result === true);
      if (await Promise.race([ping, timeout])) return isReady();
    } catch {
      // Missing admin support and driver failures use the same safe category.
    } finally {
      clearTimeout(timer);
    }
    logger.warn('readiness_failed', { component: 'db', event: 'readiness_failed' });
    return false;
  }

  return { connect, disconnect, isReady, checkReadiness };
}
