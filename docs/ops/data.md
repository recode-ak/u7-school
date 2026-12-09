# Данные пользователей: каталоги и скрипты

**Назначение:** что лежит в `data/`, что из этого защищено git, какими скриптами делать операции с данными. Правило сохранности и протокол опасной задачи — раздел «Данные пользователей» `AGENTS.md`; бэкап и восстановление — [backup.md](./backup.md).

Данные БД — JSON-файлы в `data/` (каталог задаётся переменной `DB_DIR`, по умолчанию `./data`).

## Каталоги

**Не защищены git** — живые данные, удаление или перезапись = безвозвратная потеря:

- `data/users/`, `data/streams/`, `data/jobs/`, `data/wish/`, `data/questionnaires/`, `data/peer-review/`, `data/messages/`, `data/bot/`;
- `data/conversations/` — снимки бесед `dmg-ui`, файл на собеседника, имя — sha256 собеседника; входит в бэкап;
- `data/links/` — ссылки на экраны бота: `open-school-bot/<код>.json` с адресом экрана; параметры адреса — данные человека; входит в бэкап;
- `data/backup/`, `data/backup-adhoc/` — снимки и ручные копии;
- `data/oplog/` — лог операций DMG, JSONL по дням; в бэкап не входит; хранится 90 дней — старше бот удаляет сам (D-86 пакета); чтение — `bun run oplog`;
- `data/replay/` — записи отсева повторов команд DMG, TTL 24 ч (D-56 пакета `dmg-core`); в бэкап не входит, просроченные удаляет сам бот.

**Защищены git** (контент) — перечень и проверка `git ls-files` в `AGENTS.md` «Данные пользователей»; с ними обычный gitflow, но незакоммиченные правки не затирать.

## Скрипты и команды

Использовать их, а не ручные операции:

- `bun run backup` (= `bash scripts/backup.sh <причина>`) — **системный** бэкап в `data/backup/` (ротация, offsite; server-ops). `bun run backup:adhoc <причина> <путь...>` (или `--courses`) — ручная копия «на всякий случай» в `data/backup-adhoc/`: в ротацию и offsite не попадает.
- Точечные операции — скрипты `scripts/` (`call-uc.ts`, `distribute-lesson.ts`, `distribute-mentor.ts`, `update-stream-snapshot.ts`, `migrate-user-names.ts`, `list-lessons.ts`), а не ручная правка JSON.
  - `update-stream-snapshot.ts` — привести идущий поток к текущей версии модуля через UC `stream` (предпросмотр → подтверждение → применение, `--dry-run` — только предпросмотр); перед применением на живых данных — остановить бота и `bun run backup`.
  - `migrate-user-names.ts` — привести имена пользователей к правилу трека `my-profile` (непригодные и «друг» → «Без имени» + `nameSource: 'default'`; имена, заданные людьми, не трогаются; одноразово; `--dry-run` — только отчёт). Порядок при выкатке:
    1. остановить бота: `pm2 stop u7-school-bot`;
    2. `bun run backup`;
    3. `DB_DIR=./data bun run data:audit` — файл разбирается целиком;
    4. `DB_DIR=./data bun run scripts/migrate-user-names.ts --dry-run` — прочитать отчёт и сохранить рядом со снимком; **ждать подтверждения Нурболата**;
    5. `DB_DIR=./data bun run scripts/migrate-user-names.ts`, ответить `y`;
    6. `DB_DIR=./data bun run data:audit` и повтор `--dry-run` (должно быть «Менять нечего.»);
    7. запустить бота: `pm2 start u7-school-bot`.

    Откат — восстановление из снимка шага 2 (`docs/ops/backup.md`, «Восстановление»); руками JSON не править.
  - `call-uc.ts` отказывает в командах, чью Telegram-часть делает только бот (тема, уведомления, группа: `create-stream`, `complete-stream`, `drop-student` и др.) — их выполняют через бота.
- `bun run seed:fixtures` и `DB_DIR=./data/fixtures` — тестовые фикстуры; генерацию и seed — никогда в сторону реальных данных.
- `bun run start:prod` / `start:prod:stop` / `start:prod:restart` — прод под pm2; перезапуск влияет на живой сервис.
