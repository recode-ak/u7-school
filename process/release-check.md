# Ручная проверка релиза

**Назначение:** ручная проверка ближайшего релиза. Здесь лежат кейсы проверки и решения по замечаниям Нурболата. Ближайший релиз — `0.18.0` (Т1 «Мои задачи», новый формат разработки). Последний выкаченный — `0.17.2` (2026-12-10, хвосты `profile-cards` после архивации, без живого прогона — [summary-tails.md](../conductor/archive/profile-cards_20261210/), «Разобрано после архивации»). До него — `0.17.1` (2026-12-10: `0.17.0` — треки `test-audit-u7`, `my-profile`, `profile-cards`; `0.17.1` — миграция имён чистит знаки; миграция имён применена, 39 из 437). Четыре прогона `0.17.0` (замечания № 1–31), ход выкатки `0.17.0` и `0.17.1` — в [summary-tails.md](../conductor/archive/profile-cards_20261210/) трека `profile-cards`. До него — `0.16.0` (2026-12-09, треки `multi-enrollment` и `sensitive-replay-logs`): живой прогон `multi-enrollment` Нурболат прошёл 2026-12-09, `sensitive-replay-logs` — без прогона; кейс, замечания и ход выкатки — в [summary-tails.md](../conductor/archive/multi-enrollment_20261208/) трека `multi-enrollment`. До него — `0.15.0`, `0.14.2`, `0.14.1` (2026-12-08) и `0.14.0` (2026-12-08, треки `questionnaire-redesign` и `questionnaire-choice`: анкета на `dmg-ui`, старый механизм UI снят, шаг занятия новыми сообщениями): ручную проверку Нурболат прошёл 2026-12-08; кейсы, замечания и ход выкатки — в [summary-tails.md](../conductor/archive/questionnaire-choice_20261207/) трека `questionnaire-choice`. До него — `0.13.0` (2026-12-07, трек `main-menu-dmg-ui`, главное меню и `/start` на `dmg-ui`): [summary-tails.md](../conductor/archive/main-menu-dmg-ui_20261207/) трека. До него — `0.12.0` (2026-12-07, трек `mentoring-dmg-ui`, хаб ментора): [summary-tails.md](../conductor/archive/mentoring-dmg-ui_20261206/) трека. До него — `0.11.0` (2026-12-06, трек `field-meaning`): без ручной проверки, ход выкатки — в [summary-tails.md](../conductor/archive/field-meaning_20261206/) трека; пункты 0.7.x–0.10.0 — в `summary-tails.md` треков [courses-dmg-ui](../conductor/archive/courses-dmg-ui_20261126/), [streams-group-wizard](../conductor/archive/streams-group-wizard_20261202/), [learning-dmg-ui](../conductor/archive/learning-dmg-ui_20261204/) и [study-time](../conductor/archive/study-time_20261205/).

> После выкатки каждая строка таблицы переносится в `summary-tails.md` трека-владельца (с датой), а таблица очищается к следующему релизу ([workflow.md](../conductor/workflow.md), «Хвосты приёмки»). Непроверенный пункт «Порядка» остаётся здесь до проверки, в хвосты не уходит.

## Машинная проверка

Перед ручной проверкой, сверх `bun run check` — `bun run arch:check --strict`: незаполненные `TODO` в `label` и `description` Def (MAN-01) считаются нарушениями; заглушки Def в релиз не уходят.

## Запуск

Ручная проверка — **живой прогон**: агент ведёт кейс в web Telegram скриптом с панелью, Нурболат смотрит и пишет замечания; прототип, формат кейса и порядок — [roadmap/test-modes.md](../roadmap/test-modes.md) (до переноса в `dmg-ui`).

`DEV_TELEGRAM_ID=<свой chat id> bun run dev:fixtures`. Без `KEEP_WORLD=1` мир сеется заново при каждом запуске, с `KEEP_WORLD=1` сохраняется. Личность меняется командой `/persona <ключ>`, гид мира печатается при запуске. Часы мира переводятся вперёд командой `/clock +46m` или на время школы `/clock 00:00` ([test-worlds.md](./test-worlds.md) § 4). Уведомления персон приходят в твой чат, нажатие на кнопку уведомления идёт от текущей персоны.

## Порядок

`0.18.0`. Ручная проверка Т1 пройдена живым прогоном вслепую в A/B 2026-12-11 (карта `work/maps/2026-12-11-ab-tasks.md`, «Ручная проверка вслепую»); замечания косметические, закрыты хвостами (`work/2026-12-11-tasks-organizer/tasks.md`), повторного прогона нет — решение Нурболата. Машинная проверка: `bun run check` и `bun run arch:check --strict` — зелёные 2026-12-11.

1. `bash scripts/release.sh 0.18.0 "Мои задачи организатора; новый формат разработки"` — push и тег, с подтверждения Нурболата.
2. На сервере — `bash scripts/deploy.sh 0.18.0` (бэкап, checkout, `bun install --frozen-lockfile`, запуск, smoke); миграции нет.
3. После выкатки: ошибок `syncOrganizerTasks` в логе бота нет (при нуле изменений сверка строк не пишет); у организатора `/tasks` — «Ничего не ждёт твоего решения».

## Замечания и решения

| # | Замечание | Решение | Где |
|---|---|---|---|
