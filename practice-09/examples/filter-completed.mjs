// Проверка фильтра чтения ПР9: GET /api/tasks?completed=true.
// Сервер ПР9 доступен только на чтение, поэтому запрос выполняется к запущенному API.
const base = process.env.API_URL?.trim() || 'http://127.0.0.1:5505';
const url = `${base}/api/tasks?completed=true`;
const response = await fetch(url);
const payload = await response.json();

// Полный ответ: каждая задача — отдельной строкой, чтобы было читаемо на экране.
const lines = [
  '{',
  '  "data": [',
  ...payload.data.map(
    (task, index) => `    ${JSON.stringify(task)}${index < payload.data.length - 1 ? ',' : ''}`,
  ),
  '  ],',
  `  "meta": ${JSON.stringify(payload.meta)}`,
  '}',
];

console.log(`GET ${url} → HTTP/${response.status} ${response.statusText}`);
console.log(`Content-Type: ${response.headers.get('content-type')}`);
console.log(lines.join('\n'));

const onlyCompleted = payload.data.every((task) => task.completed === true);
process.exitCode = response.status === 200 && onlyCompleted ? 0 : 1;
