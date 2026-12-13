import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

function memoryLogger() {
  const events = [];
  return {
    events,
    info: (event, fields) => events.push({ level: 'info', event, ...fields }),
    error: (event, fields) => events.push({ level: 'error', event, ...fields }),
  };
}

function fakeServer(onClose) {
  let closed = 0;
  return {
    get closed() {
      return closed;
    },
    close(callback) {
      closed += 1;
      onClose?.(callback);
      if (!onClose) {
        callback();
      }
    },
  };
}

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  let poolClosed = 0;
  const order = [];
  const server = {
    close(callback) {
      order.push('server.close');
      callback();
    },
  };
  const pool = {
    async end() {
      poolClosed += 1;
      order.push('pool.end');
    },
  };
  const logger = memoryLogger();
  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 1000 });
  const result = await shutdown('SIGTERM');
  assert.deepEqual(result, { stopped: true });
  assert.deepEqual(order, ['server.close', 'pool.end']);
  assert.equal(poolClosed, 1);
  assert.equal(logger.events.at(-1).event, 'shutdown_complete');
  assert.equal(logger.events.at(-1).signal, 'SIGTERM');
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let poolClosed = 0;
  let releaseServer;
  const server = {
    close(callback) {
      releaseServer = callback;
    },
  };
  const pool = {
    async end() {
      poolClosed += 1;
    },
  };
  const shutdown = createShutdown({ server, pool, logger: memoryLogger(), timeoutMs: 1000 });
  const first = shutdown('SIGINT');
  const second = shutdown('SIGTERM');
  assert.equal(first, second);
  releaseServer();
  await Promise.all([first, second]);
  assert.equal(poolClosed, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const server = {
    close() {
      // Сервер «завис»: callback не вызывается, соединения не закрываются.
    },
  };
  const logger = memoryLogger();
  const shutdown = createShutdown({
    server,
    pool: { end: async () => {} },
    logger,
    timeoutMs: 30,
  });
  await assert.rejects(() => shutdown('SIGTERM'), /30 мс/);
  assert.equal(logger.events.at(-1).event, 'shutdown_failed');
});

test('shutdown без server и pool завершается сразу', async () => {
  const shutdown = createShutdown({ timeoutMs: 1000 });
  assert.deepEqual(await shutdown(), { stopped: true });
});

test('shutdown пробрасывает ошибку закрытия сервера', async () => {
  const failure = new Error('close failed');
  const shutdown = createShutdown({
    server: fakeServer((callback) => callback(failure)),
    timeoutMs: 1000,
  });
  await assert.rejects(() => shutdown('SIGTERM'), failure);
});
