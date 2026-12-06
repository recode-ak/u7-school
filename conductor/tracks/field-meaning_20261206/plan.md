# План: `field-meaning_20261206` — смысл поля в `dmg-core`, показ — в `dmg-ui`

[Spec](./spec.md). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), DeepSeek — [deepseek.md](../../architecture/deepseek.md), правка пакета — [platform-edit.md](../../architecture/platform-edit.md), номера ID — [numbering.md](../../architecture/numbering.md). Гейт фазы u7-school — `bun run check`, `arch:check`, `dmg:check`, `graph` без нарушений; гейт пакета — `check` и `e2e` (`dmg-core`), `check` и `smoke` (`dmg-ui`). Коммиты — только файлы трека (параллельно в соседнем окне идёт ручная проверка 0.10.0).

## Модели и усилие

- **Бриф — Sonnet** (`dmg-tech-lead`), **приёмка брифа — Opus**.
- **Ревью — Opus**; правки по ревью — flash.
- **Два красных круга flash по одной причине — шаг на Sonnet**; по разным — разбор оркестратора.
- После каждого запуска автора — `scripts/agent-gate.ts` (в пакете — его гейт), `git diff --numstat`, grep-критерии брифа; строка расхода — «Пилот ролей» `summary.md`.
- **Push `main` и тегов пакетов** — разрешён Нурболатом на границах Ф1 и Ф2 (2026-12-06, терминал) после зелёного гейта пакета и ревью; `herald notify` о пуше. Прочие push — по прежним правилам.

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 `dmg-core`: смысл поля | Стандарт — API пакета, метка рядом с границей доверия (`sensitive`) | Sonnet `high` | Sonnet `high` | Opus (`dmg-domain-author`, пакет) | Opus `high` |
| Ф2 `dmg-ui`: форма из входа UC | Стандарт — API пакета, новое поведение формы | Sonnet `high` | Sonnet `high` | Opus (`dmg-ui-author`, API пакета) | Opus `high` |
| Ф3 u7-school: поток — эталон | Стандарт — первый перенос смысла в домен, образец для Ф4 и `mentor` | Sonnet `high` | Sonnet `high` | домен — Opus; формы — flash | Opus |
| Ф4 u7-school: отзыв | По образцу Ф3 — один круг | оркестратор | — (срез описывает оркестратор) | flash | Opus |
| Ф5 Документы и итог | По образцу и механика | оркестратор | — | `documentarian` Sonnet; итог — Opus | Opus |

Риски: `@valibot/to-json-schema` 1.7.1 в u7-school теряет `hint` и `sensitive` — тест JSON Schema обязан идти на версии, стоящей у потребителя; метки после `transform` не попадут в JSON Schema; `v.examples` при уточнении во входе UC склеиваются — уточнение примера отдельным ключом; смысл внутри `v.optional`/`v.nullish` — чтение двух слоёв, как `FieldDescription`; смена текстов ошибок проверки входа UC ломает тесты UC и снимки, закрепляющие сообщения.

---

## Фаза 1: `dmg-core` — смысл поля в схеме [checkpoint: cd87c1f]

Репо `~/dev/tools/dmg/dmg-core`, тег `v0.13.0`.

- [x] Task: Базовая линия — u7-school: `bun run check`, `CI=true bun test`, `bun run graph` (узлы, рёбра); пакеты: `check`/`e2e` `dmg-core`, `check`/`smoke` `dmg-ui`; версии `dmg-core` `0.12.0`, `dmg-ui` `0.18.0`, `@valibot/to-json-schema` по репо; числа — в `summary.md` `7be1bd4`
- [x] Task: Бриф Ф1 (`dmg-tech-lead`) — форма API: `F.*(label, meaning)` и метка для любой схемы; класс чтения смысла (два слоя обёртки, вложенные `pipe`, внешний слой побеждает); уточнение во входе UC; ключи `title` / `hint` / `examples`, уточнение примера отдельным ключом; `F.sensitive`/`F.secret` с примером — ошибка определения; правило текстов `DOM-NN`; новое решение `D-NN` пакета; тесты, закрепляющие состав `F`, экспорты и JSON Schema входов; приёмка — Opus `6d0e732` — [бриф](./slices/f1-dmg-core-meaning.md)
- [x] Task: Red (`dmg-test-designer`) — смысл задаётся в `F.*` и меткой; переживает `v.pick`, `v.optional`, `v.nullish`, перенос во вход UC; уточнение во входе UC побеждает; чтение в простые данные; JSON Schema содержит `title`, `hint`, `examples`; метка до `transform` видна, после — нет (поведение зафиксировано); `F.sensitive` + пример — отказ
- [x] Task: Реализация (`dmg-domain-author` Opus) — класс чтения, `F.*` и метка, уточнение входа, проверка примера у чувствительного поля; подъём `@valibot/to-json-schema` до `^1.8.0` — `dmg-core` `10db415`
- [x] Task: Ревью (`dmg-reviewer` Opus); документы пакета (`documentarian`) — `rules.md` (`DOM-NN`), `decisions.md` (новое решение), гайд полей, `llms.txt`, `docs:impact` — `dmg-core` `10db415` (срез и документы), `db0d0ca` (В-1)
- [x] Task: Гейт пакета, коммит, версия `0.13.0`, тег; push `main` и тега (разрешён), `herald notify` — `dmg-core` `1dde3f7`, тег `v0.13.0` опубликован (push — по команде Нурболата в терминале: авто-режим отклонил разрешение плана)
- [x] Task: Conductor - User Manual Verification 'Фаза 1: `dmg-core` — смысл поля в схеме' (Protocol in workflow.md)

**Приёмка:** `check` и `e2e` `dmg-core` зелёные; удаления тестов — по таблице TST-08; JSON Schema с `title`, `hint`, `examples` на версии `^1.8.0`; чувствительное поле с примером отвергается; решение и `DOM-NN` записаны; тег `v0.13.0` опубликован. Закрывает ФР-1…ФР-6, критерий 1.

## Фаза 2: `dmg-ui` — форма действия из входа UC [checkpoint: 3a2beab17]

Репо `~/dev/tools/dmg/dmg-ui`, тег `v0.19.0`. Начало — после тега `dmg-core` и `bun install` в `dmg-ui`.

- [x] Task: Бриф Ф2 (`dmg-tech-lead`) — `fields: [...]` действия с правкой отдельных полей, без списка — все поля UC; приоритет экран → вход UC → поле сущности; поле со своим типом берёт смысл у поля домена (ФР-9); `FieldDescription` читает смысл через класс ядра, а сам добавляет показ; удаление `fieldHint` без реэкспорта; `peerDependencies` `dmg-core ^0.13.0`; правило совместимости `input` ↔ UC — не вводить, запись `DISC-UI`; приёмка — Opus — `dmg-ui` `d2b47dc` (подъём `dmg-core` v0.13.0); `fields: 'all'` вместо неявного «все поля» — [бриф](./slices/f2-dmg-ui-action-fields.md)
- [x] Task: Red (`dmg-test-designer`) — форма из списка полей UC; правка поля поверх (подпись, тип, варианты); приоритет трёх уровней; поле с иным типом и смыслом домена; без списка — все поля; `fieldHint` нет в экспортах
- [x] Task: Реализация (`dmg-ui-author` Opus) — действие экрана со списком полей входа UC; `FieldDescription` через ядро; удалить `fieldHint`; `packages/example` на форме из UC — `dmg-ui` `ded6e0f`
- [x] Task: Ревью (`dmg-reviewer` Opus); документы (`documentarian`) — `frontend-tasks-fields.md`, `-form.md`, `-status.md`, `story-screen-notification.md`, `decisions.md` (новое решение `D-UI`, поломки перечислены), `llms.txt` — `dmg-ui` `ded6e0f` (срез, документы, правки по ревью; D-UI-151, DISC-UI-30)
- [x] Task: Гейт пакета, коммит, версия `0.19.0`, тег; push `main` и тега (разрешён), `herald notify` — `dmg-ui` `e47def9`, тег `v0.19.0` опубликован (push — по «запушивай» Нурболата в терминале)
- [x] Task: Conductor - User Manual Verification 'Фаза 2: `dmg-ui` — форма действия из входа UC' (Protocol in workflow.md)

**Приёмка:** `check` и `smoke` `dmg-ui` зелёные; в `packages/` и `docs/` нет `fieldHint`; пример использует форму из UC; решение `D-UI` записано, тег `v0.19.0`. Закрывает ФР-7…ФР-10, критерий 2.

## Фаза 3: u7-school — домен потока и 4 формы потока (эталон) [checkpoint: f24d509a2]

- [x] Task: Подъём пакетов по [platform-edit.md](../../architecture/platform-edit.md) — `dmg-core#v0.13.0`, `dmg-ui#v0.19.0`, `@valibot/to-json-schema ^1.8.0` (запись в `tech-stack.md`), `bun install`, `dmg:sync`, `agents:sync`; `check` зелёный; граф: появились `hint` и `sensitive` во входах UC, UI-26 видит чувствительные поля — новые нарушения разобрать — граф 512/855 (как база), нарушений нет; `check` 6291 pass; `fieldHint` (удалён в 0.19.0) в 3 файлах заменён мостом `F.meaning(схема, { hint })` до задач Ф3/Ф4 — `55a5852`
- [x] Task: Бриф Ф3 (`dmg-tech-lead`) — тексты `entries` `StreamState` (до `transform`), уточнения входов `CreateStream`, `EditStream` (место и кодовое слово: «пусто — убрать»), сообщения проверок в домене, формы `streamCreate`, `streamEdit` ×2, `streamEnroll` через `fields`, `startDate` по зоне школы (ФР-9), `key` → `enrollmentKey` в `frontend/streams/logic`; приёмка — Opus — [бриф](./slices/f3-u7-stream-meaning.md); В-1 (подсказки правки «Пусто — убрать …») — вариант А оркестратором
- [x] Task: Red (`dmg-test-designer`) — смысл полей потока и уточнения входов; сообщения проверок входа UC; снимки превью четырёх форм не меняются — 55 red по существу (D1–D4, F1–F2), тесты — в коммите реализации
- [x] Task: Реализация — домен (`dmg-domain-author` Opus): смысл и сообщения в `entries` и входах UC; формы (`dmg-ui-author` flash): `fields`, правки поверх домена, `scode` и тесты, удаление `stream-form.ts` и ручных `v.title` / `v.examples` / `fieldHint` — `e36133709`
- [x] Task: Ревью (`dmg-reviewer` Opus); гейт — `e36133709` (срез, правки по ревью); check 6304 pass, граф 512/855, снимки не тронуты
- [x] Task: Conductor - User Manual Verification 'Фаза 3: u7-school — домен потока и 4 формы потока (эталон)' (Protocol in workflow.md)

**Приёмка:** `stream-form.ts` удалён; в `platform/ui/src/streams` нет `fieldHint` и ручных `v.title` / `v.examples` у полей UC; снимки превью совпадают или расхождения объяснены построчно; гейт зелёный. Закрывает ФР-11, ФР-12 (поток).

## Фаза 4: u7-school — форма отзыва [checkpoint: a6c3c81c1]

- [x] Task: Срез (оркестратор, по образцу Ф3) — смысл и сообщение проверки текста отзыва в `ReviewState` и входе `CreateReview`; форма `write` экрана `review-input` через `fields`; удалить `fieldHint`; реализация — flash — `dee7d7550`; [бриф](./slices/f4-u7-review-meaning.md); В-1 (Нурболат): `F.sensitive` текста оставить — форма на своём `input` со схемой домена, не `fields` (иначе замечания маскируются); запись `discussion.md` `dmg-ui` `5381ac3`
- [x] Task: Ревью (`dmg-reviewer` Opus); гейт — `dee7d7550` (срез и правки по ревью: D2 удалён как тавтология); check 6306 pass, граф 512/855, снимки не тронуты
- [x] Task: Conductor - User Manual Verification 'Фаза 4: u7-school — форма отзыва' (Protocol in workflow.md)

**Приёмка:** `grep -r fieldHint platform/ui/src` пусто; снимок формы отзыва совпадает; 15 ключей строк не тронуты; гейт зелёный. Закрывает ФР-11, ФР-12 (отзыв), критерий 3.

## Фаза 5: Документы и итог [checkpoint: f67757567]

- [x] Task: Документы проекта (`documentarian` Sonnet, сверка Opus) — `conductor/architecture/` (фронт, решения проекта, если есть), `docs/`; п. 14 в `queue.md` и строка `roadmap.md` — закрыть ссылкой на итог; `controllers-transition.md` — «форма по схеме → `mentor`» снять — `df9ee30`; ссылки на итог ведут в `tracks/` — при архивации перевести на `archive/`
- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии, `check`, `arch:check`, `dmg:check`, `graph` (узлы и рёбра); ручная проверка на тестовом мире — мастер потока, правка потока, запись в поток, отзыв; кейсы — в `release-check.md` — `5ec82a0`: 6306 pass / 0 fail (база 6291), граф 512/855
- [x] Task: `summary.md` (Opus) — «было → стало», TST-08, расход моделей, решения без ответа; архив по [workflow.md](../../workflow.md) — `b579e64`; хвосты — `summary-tails.md` (13, `dmg-core` `9d9f500`); архив — после контрольной точки
- [x] Task: Conductor - User Manual Verification 'Фаза 5: Документы и итог' (Protocol in workflow.md)

**Приёмка:** критерий 4 spec; число узлов и рёбер графа совпадает с базовой линией; `docs --check` чист; трек в архиве, следующий в очереди — `mentor`.
