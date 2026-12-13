# История изменений

## 1.0.0

### Добавлено

- liveness и readiness endpoints `/health/live` и `/health/ready`: readiness проверяет базу и отдаёт версию релиза.
- Структурированные JSON-логи с уровнями, request id в ответе и в записи, длительностью и скрытием `password`, `authorization`, `cookie` и `connectionString`.
- Корректное завершение по `SIGINT`/`SIGTERM` с таймаутом 10 секунд: сервер перестаёт принимать соединения, пул закрывается, повторный вызов безопасен.
- Конфигурация окружения `API_HOST`, `NODE_ENV`, `LOG_LEVEL`, `RELEASE_VERSION` и `CORS_ORIGIN` с проверкой значений при старте.
- Production-образ на `node:24-alpine` с непривилегированным пользователем и healthcheck, запуск API и PostgreSQL через Docker Compose.
- Smoke-проверка запущенного экземпляра и проверка заполненности релизных документов.
- GitHub Actions: quality gate, подготовка тестовой базы, DB-тест и сборка образа.

### Изменено

- Приложение создаётся с логгером, версией релиза и явным CORS origin; health-маршруты подключены раньше `/api`.
- При `NODE_ENV=production` запуск с `ENABLE_DEBUG_RESET=true` или `CORS_ORIGIN=*` отклоняется.
- Сообщение об ошибке запуска пишется в журнал или в stderr, даже если конфигурация ещё не прочитана.

### Исправлено

- При остановленном PostgreSQL ошибка подключения (`ECONNREFUSED` и похожие системные коды) переводится в `503 DATABASE_UNAVAILABLE`, а не в `500 INTERNAL_ERROR`.
- Smoke-проверка больше не передаёт неизвестный query-параметр `limit`, из-за которого API отвечал `400 INVALID_QUERY`.
- Параметры `app.listen` передаются в правильном порядке `port, host`, поэтому `API_HOST` действительно влияет на привязку сокета.
