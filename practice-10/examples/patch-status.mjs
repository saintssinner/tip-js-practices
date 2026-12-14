// Проверка разделения чтения и записи ПР10: PATCH обновляет статус и приоритет.
const base = process.env.API_URL?.trim() || 'http://127.0.0.1:5505';
const url = `${base}/api/tasks/4`;
const body = JSON.stringify({ completed: true, priority: 'high' });
const response = await fetch(url, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body,
});
const payload = await response.json();

console.log(`PATCH ${url}`);
console.log(`Тело запроса: ${body}`);
console.log(`HTTP/1.1 ${response.status} ${response.statusText}`);
console.log('Ответ:', JSON.stringify(payload));
process.exitCode = response.status === 200 ? 0 : 1;
