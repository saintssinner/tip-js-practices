// Сквозная проверка ПР13: HTTP-запросы к приложению и фактическое состояние таблиц.
// Создание, изменение и удаление задачи выполняются через API, а результат
// каждой операции проверяется отдельным SELECT в PostgreSQL.
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';
import { createPostgresStore } from '../src/store.js';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) throw new Error('Не задан DATABASE_URL.');

const pool = createPool(connectionString);
const store = createPostgresStore(pool);
const app = createApp({ store, enableDebugReset: true });
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

async function call(path, options) {
  const response = await fetch(origin + path, options);
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

try {
  await store.reset();

  console.log('1. POST /api/tasks — создание через HTTP');
  const created = await call('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Сквозная проверка КР5', priority: 'high', categoryId: 2 }),
  });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  console.log(`   → ${created.status} Created, Location: /api/tasks/${id}`);

  const row = await pool.query(
    'SELECT id, title, completed, priority, category_id FROM public.tasks WHERE id = $1',
    [id],
  );
  assert.equal(row.rows[0].title, 'Сквозная проверка КР5');
  console.log('   → строка в таблице tasks:', JSON.stringify(row.rows[0]));

  console.log('2. PATCH /api/tasks/:id — обновление статуса через HTTP');
  const patched = await call(`/api/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed: true }),
  });
  assert.equal(patched.status, 200);
  const after = await pool.query('SELECT completed FROM public.tasks WHERE id = $1', [id]);
  assert.equal(after.rows[0].completed, true);
  console.log(`   → ${patched.status} OK, в БД completed = ${after.rows[0].completed}`);

  console.log('3. DELETE /api/tasks/:id — удаление через HTTP');
  const removed = await call(`/api/tasks/${id}`, { method: 'DELETE' });
  assert.equal(removed.status, 204);
  const gone = await pool.query('SELECT count(*)::int AS n FROM public.tasks WHERE id = $1', [id]);
  assert.equal(gone.rows[0].n, 0);
  console.log(`   → ${removed.status} No Content, строк с id ${id} в таблице: ${gone.rows[0].n}`);
  console.log('Все проверки состояния БД пройдены.');
} finally {
  await store.reset();
  server.close();
  await pool.end();
}
