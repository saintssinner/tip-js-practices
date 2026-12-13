import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createLogger, requestLogger } from '../../src/logger.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

function memoryOutput() {
  const lines = [];
  return {
    lines,
    write(chunk) {
      lines.push(chunk);
      return true;
    },
  };
}

const clock = {
  timestamp: () => '2026-01-01T10:00:00.000Z',
  now: () => 0,
};

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const output = memoryOutput();
  const logger = createLogger({ level: 'info', output, clock });
  assert.equal(logger.info('http_request', { status: 200 }), true);
  assert.equal(output.lines.length, 1);
  assert.match(output.lines[0], /\n$/);
  assert.equal(output.lines[0].indexOf('\n'), output.lines[0].length - 1);
  const record = JSON.parse(output.lines[0]);
  assert.equal(record.timestamp, '2026-01-01T10:00:00.000Z');
  assert.equal(record.level, 'info');
  assert.equal(record.event, 'http_request');
  assert.equal(record.status, 200);
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const output = memoryOutput();
  const logger = createLogger({ level: 'warn', output, clock });
  assert.equal(logger.debug('ignored'), false);
  assert.equal(logger.info('ignored'), false);
  assert.equal(logger.warn('kept', { attempt: 1 }), true);
  assert.equal(logger.error('kept', { fatal: false }), true);
  assert.deepEqual(
    output.lines.map((line) => JSON.parse(line).event),
    ['kept', 'kept'],
  );
  assert.throws(() => createLogger({ level: 'trace', output, clock }), /уровень/i);
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const output = memoryOutput();
  const logger = createLogger({ level: 'debug', output, clock });
  logger.debug('secret_check', {
    password: 'plain',
    Authorization: 'Bearer token',
    cookie: 'sid=1',
    connectionString: 'postgresql://user:pass@host/db',
    nested: { PASSWORD: 'inside', safe: 'ok', deeper: [{ Cookie: 'a=1' }] },
    list: [{ password: 'array' }],
  });
  const record = JSON.parse(output.lines[0]);
  assert.equal(record.password, '[REDACTED]');
  assert.equal(record.Authorization, '[REDACTED]');
  assert.equal(record.cookie, '[REDACTED]');
  assert.equal(record.connectionString, '[REDACTED]');
  assert.equal(record.nested.PASSWORD, '[REDACTED]');
  assert.equal(record.nested.safe, 'ok');
  assert.equal(record.nested.deeper[0].Cookie, '[REDACTED]');
  assert.equal(record.list[0].password, '[REDACTED]');
  const text = output.lines.join('');
  assert.equal(text.includes('plain'), false);
  assert.equal(text.includes('Bearer token'), false);
  assert.equal(text.includes('postgresql://user:pass@host/db'), false);
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', async () => {
  const output = memoryOutput();
  const logger = createLogger({ level: 'info', output });
  const server = await startServer(
    createApp({
      store: createFakeStore(),
      logger,
      releaseVersion: '1.0.0',
    }),
  );
  try {
    const { response, body } = await request(server.origin, '/api/tasks?q=секрет');
    assert.equal(response.status, 200);
    const requestId = response.headers.get('x-request-id');
    assert.match(requestId, /^[0-9a-f-]{36}$/);
    assert.equal(typeof body.meta.total, 'number');
    const record = JSON.parse(output.lines.at(-1));
    assert.equal(record.event, 'http_request');
    assert.equal(record.requestId, requestId);
    assert.equal(record.method, 'GET');
    assert.equal(record.path, '/api/tasks');
    assert.equal(record.status, 200);
    assert.equal(typeof record.durationMs, 'number');
    assert.equal(output.lines.join('').includes('секрет'), false);
  } finally {
    await server.close();
  }
});

test('requestLogger использует переданные createRequestId и clock', async () => {
  const output = memoryOutput();
  const logger = createLogger({
    level: 'info',
    output,
    clock: { timestamp: () => 'T', now: () => 0 },
  });
  let now = 100;
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'fixed-request-id',
    clock: { now: () => (now += 12.34) },
  });
  const req = { method: 'POST', originalUrl: '/api/tasks?password=secret' };
  let finish;
  const headers = {};
  const res = {
    statusCode: 201,
    set(name, value) {
      headers[name] = value;
    },
    once(event, callback) {
      assert.equal(event, 'finish');
      finish = callback;
    },
  };
  middleware(req, res, () => {});
  assert.equal(req.requestId, 'fixed-request-id');
  assert.equal(headers['X-Request-Id'], 'fixed-request-id');
  finish();
  const record = JSON.parse(output.lines[0]);
  assert.equal(record.requestId, 'fixed-request-id');
  assert.equal(record.path, '/api/tasks');
  assert.equal(record.status, 201);
  assert.equal(record.durationMs, 12.3);
});
