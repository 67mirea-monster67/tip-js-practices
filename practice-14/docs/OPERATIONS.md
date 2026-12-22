# Эксплуатация API

Из practice-14 после настройки .env выполните `docker compose config -q`, `docker compose up --build -d --wait`, затем `npm run smoke`. Готовность подтверждает HTTP 200 на /health/ready. Для остановки используйте `docker compose down`. Флаг -v удаляет том вместе с данными.

| Симптом        | Проверка                            | Действие                                                      |
| -------------- | ----------------------------------- | ------------------------------------------------------------- |
| Занят 5505     | docker ps                           | Задайте свободный API_PORT и обновите SMOKE_BASE_URL          |
| ready даёт 503 | docker compose ps                   | Запустите db и дождитесь healthy                              |
| Ошибка запуска | docker compose logs --tail 20 api   | Проверьте конфигурацию и отключите reset                      |
| HTTP 400       | Сопоставьте X-Request-Id с журналом | Проверьте фильтры и JSON                                      |
| Пустая схема   | docker compose logs --tail 20 db    | Проверьте первоначальную инициализацию тома и резервную копию |

## Копия и восстановление

Для стандартных имён из примера создайте копию вне Git и проверьте её в новой базе. При других именах замените аргументы -U и -d. Для повторной проверки выберите новое имя базы.

```sh
docker compose exec -T db pg_dump -U tip_app -Fc -f /tmp/tasks.dump tip_tasks
docker compose cp db:/tmp/tasks.dump ../../tasks.dump
docker compose cp ../../tasks.dump db:/tmp/restore.dump
docker compose exec -T db createdb -U tip_app tip_restore
docker compose exec -T db pg_restore -U tip_app -d tip_restore --exit-on-error /tmp/restore.dump
docker compose exec -T db psql -U tip_app -d tip_restore -c "SELECT count(*) FROM tasks"
```

Один экземпляр PostgreSQL остаётся точкой отказа. Учебный API без авторизации предназначен для локального запуска.
