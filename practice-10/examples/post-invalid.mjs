// Проверка серверной валидации ПР10: POST с title из одних пробелов.
// Обязательные поля priority и categoryId тоже не переданы — ответ 400.
const base = process.env.API_URL?.trim() || 'http://127.0.0.1:5505';
const url = `${base}/api/tasks`;
const body = JSON.stringify({ title: '   ' });
const response = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body,
});
const payload = await response.json();

console.log(`POST ${url}`);
console.log(`Тело запроса: ${body}`);
console.log(`HTTP/1.1 ${response.status} ${response.statusText}`);
console.log('Ответ:', JSON.stringify(payload, null, 2));
process.exitCode = response.status === 400 ? 0 : 1;
