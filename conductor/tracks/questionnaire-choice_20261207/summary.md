# Итог: `questionnaire-choice_20261207` — выбор как в старой анкете, «Пред.»/«След.», «Другое»

> Трек в работе (ветка `questionnaire-choice`). [Spec](./spec.md), [план](./plan.md).

## Базовая линия (Ф1, 2026-12-07, `ca1e81c`)

| Что | Значение |
|---|---|
| `bun run check` | зелёный |
| `CI=true bun test` | 6178 pass, 0 fail, 520 файлов, 328 снимков, 13049 `expect()`, 53 с |
| `bun run graph` | 593 узла, 997 рёбер, нарушений нет |
| Пакеты | `dmg-core` `0.14.0`, `dmg-ui` `0.21.0` |

## Удалённые тесты

| Тест (фаза) | Что защищал → где покрыто |
|---|---|
| Ф2 `.ar.answer` `it.each(['mon,tue'],['tue,mon'])` «читается условием any-of» | any-of составного кода → `questionnaire-engine.test.ts` «any-of на multiple-вопросах» |
| Ф2 `.ar.answer` «условный вопрос пропускается при ответе без пересечения» | пропуск условного → движок «`tue,wed` без пересечения», тесты `route` и снятия в `.ar.reanswer` |
| Ф2 `u7-app.oplog` «в записи getRespondentView нет кода ответа…» (написан и снят в Ф2) | у query oplog пишет только `result.size` — проверка всегда зелёная; метку держит `questionnaire.sensitive.test.ts` |
| Ф2 движок `getProgress` base/intensive, «вопрос чужой ветки», «до intensity total = 8» | состав маршрута → тесты `route`; позиция — один оставленный тест `getProgress` |
| Ф2 `.ar.back` «предыдущий берётся по маршруту» | движок `getPrevious` «цепочка при q1 = b» |
| Ф2 `.ar.reanswer` «цепочка q1 → q2 → q3: смена q1 на b снимает оба» | движок `retainOnRoute` «цепочка»; проводка снятия — тест `intensity` base→intensive |
| Ф2 `.ar.view` «вопрос без ответа: answer и clarifying ключей не имеют» | «первый вопрос без ответа: только code, kind, text, options, index, total» |
| Ф2 `.ar.clarification` ожидания вида после «Другое» | `.ar.view` «на шаге уточнения» |
| Ф2 backend `answer.uc` «переответ заменяет запись на месте» | `.ar.reanswer` «одна запись на questionCode»; сохранение — счастливый путь UC |
| Ф2 backend `get-respondent-view.uc` «после «Пред.»: прежний ответ и hasPrevious» | правила вида — `.ar.view`; выход UC — «выход проходит схему выхода Def» |
| Ф2 `json-repo` отдельная проверка «нет ответа на q0» | тавтология к `toMatchObject` (ответы только `q1`) |
| Ф2 `.state` «старая запись без флага: ключа нет», «отклоняет `awaitingClarification: false`» | поведение valibot; оставлен «запись с шагом уточнения: флаг сохраняется» |
| Ф2 `u7-app.oplog` проверка `SECRET.clarification` в записях `answer` | `test.each` «в строках JSONL нет: текст уточнения» |
| Ф2 `.ar.back` «приглашение Лайкерта — NOT_IN_PROGRESS» | строка `invited` в `it.each` статусов |
