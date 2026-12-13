import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function withApp(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  const store = {
    async ping() {
      throw new Error('liveness не должен обращаться к базе');
    },
    async listTasks() {
      throw new Error('liveness не должен обращаться к базе');
    },
  };
  await withApp({ store, releaseVersion: '1.0.0' }, async (origin) => {
    const { response, body } = await request(origin, '/health/live');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ok' });
  });
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  const store = createFakeStore();
  await withApp({ store, releaseVersion: '1.0.0' }, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ready', version: '1.0.0' });
  });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  const store = Object.assign(createFakeStore(), {
    async ping() {
      throw Object.assign(new Error('password authentication failed for user "tip_app"'), {
        code: '28P01',
        host: '127.0.0.1',
        detail: 'connection to server at 127.0.0.1, port 5432 failed',
      });
    },
  });
  await withApp({ store, releaseVersion: '1.0.0' }, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');
    assert.equal(response.status, 503);
    assert.deepEqual(body, { status: 'not_ready', version: '1.0.0' });
    const text = JSON.stringify(body);
    assert.equal(text.includes('28P01'), false);
    assert.equal(text.includes('password'), false);
    assert.equal(text.includes('127.0.0.1'), false);
  });
});

// Вариант 7: разрешённый origin задаётся конфигурацией, wildcard в production запрещён.
test('вариант 7: CORS отдаёт настроенный origin вместо wildcard', async () => {
  const store = createFakeStore();
  await withApp({ store, corsOrigin: 'http://127.0.0.1:5173' }, async (origin) => {
    const { response } = await request(origin, '/api/tasks', {
      headers: { Origin: 'http://127.0.0.1:5173' },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');
    assert.match(response.headers.get('vary'), /Origin/i);
    assert.equal(response.headers.get('x-request-id'), null);
  });
  await withApp({ store }, async (origin) => {
    const { response } = await request(origin, '/api/tasks');
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
  });
});
