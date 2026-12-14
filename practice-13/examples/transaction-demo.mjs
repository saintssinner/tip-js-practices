// Демонстрация транзакции ПР13: BEGIN → UPDATE → ошибка второй команды → ROLLBACK.
// Вторая команда нарушает первичный ключ categories_pkey, поэтому обе части
// откатываются и title задачи возвращается к исходному значению.
import { createPool } from '../src/db.js';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) throw new Error('Не задан DATABASE_URL.');

async function changeInTransaction(client) {
  await client.query('BEGIN');
  try {
    const first = await client.query(
      "UPDATE public.tasks SET title = 'Проверка транзакции' WHERE id = 4 RETURNING id, title",
    );
    console.log('  шаг 1 (UPDATE):', first.rows[0]);
    const second = await client.query(
      "INSERT INTO public.categories (id, name) VALUES (1, 'Учёба') RETURNING id",
    );
    console.log('  шаг 2 (INSERT):', second.rows[0]);
    await client.query('COMMIT');
    console.log('  COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    console.log(`  шаг 2: ошибка ${error.code} — ${error.constraint} : ${error.detail}`);
    console.log('  ROLLBACK');
  }
}

const pool = createPool(connectionString);
try {
  const before = await pool.query('SELECT title FROM public.tasks WHERE id = 4');
  console.log('до транзакции title задачи 4:', before.rows[0].title);

  const client = await pool.connect();
  await changeInTransaction(client);
  client.release();

  const after = await pool.query('SELECT title FROM public.tasks WHERE id = 4');
  console.log('после ROLLBACK title задачи 4:', after.rows[0].title);
} finally {
  await pool.end();
}
