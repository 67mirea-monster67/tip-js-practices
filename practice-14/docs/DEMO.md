# Показ версии 1.0.0

Коммит определяет аннотированный тег v1.0.0. Выполните `git rev-list -1 v1.0.0`. Повторный запуск с кэшем, проверкой и чтением лога занял 5,71 с.

| Время | Действие                                                            | Результат                           |
| ----- | ------------------------------------------------------------------- | ----------------------------------- |
| 0:00  | docker compose up --build -d --wait                                 | Два healthy                         |
| 0:30  | npm run smoke                                                       | live, ready и список задач доступны |
| 1:00  | curl -i -H "X-Request-Id: demo-14" http://localhost:5505/api/health | HTTP 200 и тот же id                |
| 1:30  | docker compose logs --tail 10 api                                   | JSON с demo-14                      |
| 2:00  | docker compose stop db                                              | live 200, ready 503                 |
| 2:30  | docker compose up -d --wait db                                      | ready 200                           |
| 3:00  | docker compose stop api                                             | shutdown_complete в журнале         |

Без сети используйте уже собранный образ через `docker compose up -d --no-build`. Локально прошли 57 тестов и проверка PostgreSQL. Скриншоты находятся в отчёте КР5, [запуски CI](https://github.com/67mirea-monster67/tip-js-practices/actions/workflows/quality.yml) доступны после подключения к сети.
