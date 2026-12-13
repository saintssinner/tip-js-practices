import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function withApi(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

function json(value, method = 'POST') {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  };
}

test('health подтверждает БД и не раскрывает Express', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const { response, body } = await request(origin, '/api/health');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { data: { status: 'ok', database: 'connected' } });
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });
});

test('GET списка применяет четыре фильтра', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const answer = await request(
      origin,
      '/api/tasks?completed=false&priority=high&categoryId=2&q=%D0%BC%D0%BE%D0%B4%D0%B5%D0%BB%D1%8C',
    );
    assert.equal(answer.response.status, 200);
    assert.deepEqual(
      answer.body.data.map((task) => task.id),
      [4],
    );
    assert.equal(answer.body.meta.total, 1);
  });
});

test('GET по id различает неверный, отсутствующий и существующий id', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    assert.equal((await request(origin, '/api/tasks/0')).response.status, 400);
    assert.equal((await request(origin, '/api/tasks/999')).response.status, 404);
    const found = await request(origin, '/api/tasks/4');
    assert.equal(found.response.status, 200);
    assert.equal(found.body.data.title, 'Подготовить модель задач');
  });
});

test('POST → PATCH → DELETE сохраняет контракт', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const created = await request(
      origin,
      '/api/tasks',
      json({ title: '  Проверить тесты  ', priority: 'high', categoryId: 2 }),
    );
    assert.equal(created.response.status, 201);
    assert.equal(created.body.data.title, 'Проверить тесты');
    assert.equal(created.response.headers.get('location'), `/api/tasks/${created.body.data.id}`);

    const updated = await request(
      origin,
      `/api/tasks/${created.body.data.id}`,
      json({ completed: true }, 'PATCH'),
    );
    assert.equal(updated.response.status, 200);
    assert.equal(updated.body.data.completed, true);
    assert.equal(updated.body.data.title, 'Проверить тесты');

    const deleted = await request(origin, `/api/tasks/${created.body.data.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleted.response.status, 204);
    assert.equal(deleted.body, null);
  });
});

test('debug reset доступен только при явном включении', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    assert.equal(
      (await request(origin, '/api/debug/reset', { method: 'POST' })).response.status,
      404,
    );
  });
  await withApi({ store: createFakeStore(), enableDebugReset: true }, async (origin) => {
    const answer = await request(origin, '/api/debug/reset', { method: 'POST' });
    assert.equal(answer.response.status, 200);
    assert.deepEqual(answer.body, { data: { reset: true, total: 3 } });
  });
});

const apiError = (body) => body?.error?.code;

test('POST отклоняет неверный media type, пустой и сломанный JSON', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const wrongType = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ title: 'X', priority: 'low', categoryId: 1 }),
    });
    assert.equal(wrongType.response.status, 415);
    assert.equal(apiError(wrongType.body), 'UNSUPPORTED_MEDIA_TYPE');

    const empty = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '',
    });
    assert.equal(empty.response.status, 400);
    assert.equal(apiError(empty.body), 'INVALID_JSON');

    const broken = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title": ',
    });
    assert.equal(broken.response.status, 400);
    assert.equal(apiError(broken.body), 'INVALID_JSON');
    // Внутренний текст парсера наружу не попадает, тело ответа остаётся JSON.
    assert.equal(JSON.stringify(broken.body).includes('Unexpected'), false);
    assert.match(broken.response.headers.get('content-type'), /^application\/json/);
  });
});

test('валидация отклоняет неизвестное поле и категорию без изменения данных', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const before = await request(origin, '/api/tasks');
    const count = before.body.meta.total;

    const unknown = await request(
      origin,
      '/api/tasks',
      json({ title: 'X', priority: 'low', categoryId: 1, id: 35 }),
    );
    assert.equal(unknown.response.status, 400);
    assert.equal(apiError(unknown.body), 'VALIDATION_ERROR');
    assert.equal(typeof unknown.body.error.details.id, 'string');
    assert.equal(unknown.body.error.details.title, undefined);

    const category = await request(
      origin,
      '/api/tasks',
      json({ title: 'X', priority: 'low', categoryId: 999 }),
    );
    assert.equal(category.response.status, 400);
    assert.equal(typeof category.body.error.details.categoryId, 'string');

    const after = await request(origin, '/api/tasks');
    assert.equal(after.body.meta.total, count);
    assert.equal(
      after.body.data.some((task) => task.title === 'X'),
      false,
    );
  });
});

test('405 содержит Allow, а OPTIONS возвращает CORS-заголовки', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const put = await request(origin, '/api/tasks', { method: 'PUT' });
    assert.equal(put.response.status, 405);
    assert.equal(put.response.headers.get('allow'), 'GET, HEAD, POST, OPTIONS');

    const patchCollection = await request(origin, '/api/tasks', { method: 'PATCH' });
    assert.equal(patchCollection.response.status, 405);

    const options = await request(origin, '/api/tasks/4', { method: 'OPTIONS' });
    assert.equal(options.response.status, 204);
    assert.equal(options.response.headers.get('access-control-allow-origin'), '*');
    assert.match(options.response.headers.get('access-control-allow-methods'), /PATCH/);
    assert.match(options.response.headers.get('access-control-allow-headers'), /Content-Type/i);
    assert.equal(options.body, null);
  });
});

test('SQLSTATE внешнего ключа и соединения переводятся в безопасные ошибки API', async () => {
  const base = createFakeStore();
  const leak = Object.assign(new Error('database detail: relation "tasks" secret'), {
    code: '23503',
    detail: 'Key (category_id)=(999) is not present',
  });
  await withApi(
    {
      store: {
        ...base,
        async createTask() {
          throw leak;
        },
      },
    },
    async (origin) => {
      const answer = await request(
        origin,
        '/api/tasks',
        json({ title: 'X', priority: 'low', categoryId: 1 }),
      );
      assert.equal(answer.response.status, 400);
      assert.equal(apiError(answer.body), 'VALIDATION_ERROR');
      const text = JSON.stringify(answer.body);
      assert.equal(text.includes('database detail'), false);
      assert.equal(text.includes('23503'), false);
      assert.equal(text.includes('is not present'), false);
    },
  );
  await withApi(
    {
      store: {
        ...base,
        async ping() {
          throw Object.assign(new Error('socket secret'), { code: '08006' });
        },
      },
    },
    async (origin) => {
      const answer = await request(origin, '/api/health');
      assert.equal(answer.response.status, 503);
      assert.equal(apiError(answer.body), 'DATABASE_UNAVAILABLE');
      assert.equal(JSON.stringify(answer.body).includes('socket secret'), false);
    },
  );
});

test('гонка удаления между requireTask и PATCH возвращает 404', async () => {
  const base = createFakeStore();
  let deleted = false;
  await withApi(
    {
      store: {
        ...base,
        async getTask(id) {
          return base.getTask(id);
        },
        // requireTask уже увидел задачу, но к моменту UPDATE она удалена.
        async updateTask() {
          return null;
        },
        async deleteTask(id) {
          deleted = true;
          return base.deleteTask(id);
        },
      },
    },
    async (origin) => {
      const answer = await request(origin, '/api/tasks/4', json({ completed: true }, 'PATCH'));
      assert.equal(answer.response.status, 404);
      assert.equal(apiError(answer.body), 'TASK_NOT_FOUND');
      assert.equal(answer.body.error.details.id, 4);
      assert.equal(deleted, false);
    },
  );
});

// Вариант 7: SQLSTATE и внутренний detail не должны попадать клиенту
// ни в 400/503 с известным кодом, ни в общий 500.
test('вариант 7: внутренние детали базы не попадают в ответ 500 и 503', async () => {
  const base = createFakeStore();
  const internal = Object.assign(new Error('relation "public.tasks" does not exist'), {
    code: '42P01',
    detail: 'SQL: SELECT * FROM public.tasks',
  });
  await withApi(
    {
      store: {
        ...base,
        async listTasks() {
          throw internal;
        },
      },
    },
    async (origin) => {
      const answer = await request(origin, '/api/tasks');
      assert.equal(answer.response.status, 500);
      assert.equal(apiError(answer.body), 'INTERNAL_ERROR');
      const text = JSON.stringify(answer.body);
      assert.equal(text.includes('42P01'), false);
      assert.equal(text.includes('does not exist'), false);
      assert.equal(text.includes('SELECT * FROM'), false);
      assert.equal(text.includes('public.tasks'), false);
    },
  );
  // Ошибка соединения остаётся 503, но без SQLSTATE и текста драйвера.
  await withApi(
    {
      store: {
        ...base,
        async listCategories() {
          throw Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), {
            code: '57P01',
            detail: 'сервер закрыл соединение',
          });
        },
      },
    },
    async (origin) => {
      const answer = await request(origin, '/api/categories');
      assert.equal(answer.response.status, 503);
      assert.equal(apiError(answer.body), 'DATABASE_UNAVAILABLE');
      const text = JSON.stringify(answer.body);
      assert.equal(text.includes('57P01'), false);
      assert.equal(text.includes('ECONNREFUSED'), false);
      assert.equal(text.includes('127.0.0.1'), false);
      assert.equal(text.includes('сервер закрыл'), false);
    },
  );
});
