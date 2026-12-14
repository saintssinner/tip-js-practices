// Отладка динамического SQL ПР12: печатает запрос из query-builders.js,
// затем поднимает приложение и пишет лог реального сервера.
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';
import { createPostgresStore } from '../src/store.js';
import { buildListTasksQuery } from '../src/query-builders.js';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) throw new Error('Не задан DATABASE_URL.');

const filters = { completed: false, priority: null, categoryId: null, q: '' };
const query = buildListTasksQuery(filters);

console.log('filters =', JSON.stringify(filters));
console.log('SQL из query-builders.js:');
for (const line of query.text.split('\n')) console.log(`  ${line}`);
console.log(`  -- параметры: ${JSON.stringify(query.values)}`);

const logLines = [];
const plain = console.log.bind(console);
console.log = (...args) => {
  logLines.push(args.map(String).join(' '));
};

const pool = createPool(connectionString);
const base = createPostgresStore(pool);
const store = {
  ...base,
  async listTasks(value) {
    const built = buildListTasksQuery(value);
    console.log(
      JSON.stringify({
        level: 'debug',
        event: 'sql_generated',
        filters: value,
        sql: built.text,
        values: built.values,
      }),
    );
    return base.listTasks(value);
  },
};

const app = createApp({ store });
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const url = `http://127.0.0.1:${server.address().port}/api/tasks?completed=false`;
const response = await fetch(url);
const body = await response.json();
console.log = plain;

console.log(`\nGET /api/tasks?completed=false → ${response.status}, задач: ${body.data.length}`);
console.log('Лог сервера (запись sql_generated, SQL в одну строку):');
const { sql, ...rest } = JSON.parse(logLines.at(-1));
console.log(JSON.stringify({ ...rest, sql: sql.replace(/\s+/g, ' ') }));

server.close();
await pool.end();
