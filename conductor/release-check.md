# Ручная проверка релиза

**Назначение:** ручная проверка ближайшего релиза. Здесь лежат кейсы проверки и решения по замечаниям Нурболата. Ближайший релиз не назначен. Последний выкаченный — `0.14.0` (2026-12-08, треки `questionnaire-redesign` и `questionnaire-choice`: анкета на `dmg-ui`, старый механизм UI снят, шаг занятия новыми сообщениями): ручную проверку Нурболат прошёл 2026-12-08; кейсы, замечания и ход выкатки — в [summary-tails.md](./archive/questionnaire-choice_20261207/summary-tails.md) трека `questionnaire-choice`. До него — `0.13.0` (2026-12-07, трек `main-menu-dmg-ui`, главное меню и `/start` на `dmg-ui`): [summary-tails.md](./archive/main-menu-dmg-ui_20261207/summary-tails.md) трека. До него — `0.12.0` (2026-12-07, трек `mentoring-dmg-ui`, хаб ментора): [summary-tails.md](./archive/mentoring-dmg-ui_20261206/summary-tails.md) трека. До него — `0.11.0` (2026-12-06, трек `field-meaning`): без ручной проверки, ход выкатки — в [summary-tails.md](./archive/field-meaning_20261206/summary-tails.md) трека; пункты 0.7.x–0.10.0 — в `summary-tails.md` треков [courses-dmg-ui](./archive/courses-dmg-ui_20261126/summary-tails.md), [streams-group-wizard](./archive/streams-group-wizard_20261202/summary-tails.md), [learning-dmg-ui](./archive/learning-dmg-ui_20261204/summary-tails.md) и [study-time](./archive/study-time_20261205/summary-tails.md).

> После выкатки каждая строка таблицы переносится в `summary-tails.md` трека-владельца (с датой), а таблица очищается к следующему релизу ([workflow.md](./workflow.md), «Хвосты приёмки»). Непроверенный пункт «Порядка» остаётся здесь до проверки, в хвосты не уходит.

## Запуск

`DEV_TELEGRAM_ID=<свой chat id> bun run dev:fixtures`. Без `KEEP_WORLD=1` мир сеется заново при каждом запуске, с `KEEP_WORLD=1` сохраняется. Личность меняется командой `/persona <ключ>`, гид мира печатается при запуске. Часы мира переводятся вперёд командой `/clock +46m` или на время школы `/clock 00:00` ([guides/test-worlds.md](./guides/test-worlds.md) § 4). Уведомления персон приходят в твой чат, нажатие на кнопку уведомления идёт от текущей персоны.

## Порядок

Пусто — кейсы ближайшего релиза.

## Замечания и решения

| # | Замечание | Решение | Где |
|---|---|---|---|
