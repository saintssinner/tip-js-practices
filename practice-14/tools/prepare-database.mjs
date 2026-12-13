import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error('Для подготовки базы требуется DATABASE_URL.');
}

const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 5000 });

try {
  const schema = await readFile(new URL('../sql/01_schema.sql', import.meta.url), 'utf8');
  const seed = await readFile(new URL('../sql/02_seed.sql', import.meta.url), 'utf8');

  const existing = await pool.query(
    `SELECT to_regclass('public.tasks') IS NOT NULL AS schema_exists`,
  );

  if (existing.rows[0].schema_exists) {
    // Схема уже применена: не повторяем CREATE TABLE и не скрываем конфликт
    // через IF NOT EXISTS, а заменяем только данные учебного набора.
    await pool.query('BEGIN');
    try {
      await pool.query('DELETE FROM public.tasks');
      await pool.query('DELETE FROM public.categories');
      await pool.query(seed);
      await pool.query('COMMIT');
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
    console.log('Схема уже существует, исходные данные перезагружены.');
  } else {
    await pool.query(schema);
    await pool.query(seed);
    console.log('Схема и исходные данные PostgreSQL подготовлены.');
  }
} finally {
  await pool.end();
}
