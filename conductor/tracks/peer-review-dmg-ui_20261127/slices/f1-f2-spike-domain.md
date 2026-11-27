# Бриф: Ф1 «Спайк: беседа и текст» + Ф2 «Домен `peer-review`»

Черновик — `dmg-tech-lead` (Opus), чтением кода `dmg-ui` `v0.11.0` (`fff20ab`) и u7-school `8028912`; принят оркестратором.

## Границы

- **Ф1.** Одноразовый тест в клоне `dmg-ui` `v0.11.0` в scratchpad ([phase-modes.md](../../../architecture/phase-modes.md) §1); в git не попадает. Итог — раздел «Прототип».
- **Ф2.** Правятся: `platform/domain/src/peer-review/**` (`contract.ts`, `review/review.rules.ts`, `review/review.errors.ts`, `review/review.state.ts`, `review/uc/create-review.uc.ts`, `review/uc/list-my-reviews.uc.ts` и тесты); `backend/peer-review/src/review/uc/create-review.uc.ts` и `.test.ts`.
- **Не трогать в Ф2:** `visible` у UC (П-4 → Ф3); `runners/**` (локальные `REVIEW_MIN_CHARS`/`REVIEW_MAX_CHARS` старой сторис `campaign.story.ts:498-499` уходят с ней в Ф6); `platform/ui`, `frontend`, `data/`.

## Ф1 — вопросы спайка

| # | Вопрос | Вывод из кода | Спайк |
|---|---|---|---|
| а | Действие с `uc: createReview`: `campaignId`, `recipientId` — из адреса, `text` — от человека? | **Да, высокая.** `ActionStep.command` (`packages/core/src/screen/screen-code.types.ts:116-117`) собирает вход из `ctx.params` и `ctx.input`; образец — `assign` в `packages/example/src/frontend/todo/logic/finish-tasks/task-card.scode.ts:36`. Ловушка: путь через `defaults` не работает — `ActionField.initial` выставляется (`screen-logic.ts:143-176`), но `InputDraft.current()` его не учитывает (`input-draft.ts:72`), беседа спросит поле. Только params + `command` | не нужен |
| б | Отказ схемы 9 / 3501: повтор вопроса того же поля, тот же экран и params, без вызова UC? Выход из вопроса? | **Повтор — да, высокая** (`conversation-input.ts:80,156,199`; D-UI-47; `conversation-outcomes.ts:217`). **Находка:** у обязательного текстового поля вопрос без кнопок (`conversation-replies.ts:95-130`); прежнее сообщение экрана с «Назад» и справкой гасится (`conversation-output.ts:236,271`). Выход — верный текст или `/cancel` (`conversation.ts:322-325`), но в мосту `/cancel` уходит старому (`update-routes.ts:65-81`). Отвергнутый текст лежит в `draft.values` снимка, пока вопрос открыт (`input-draft.ts:113`) | **нужен** |
| в | Перезапись с текущим текстом 3500 — CH-01? | Лимит 4096 `utf16` (`packages/tg-bot/src/messenger/telegram.const.ts:14-15`), `v.maxLength` — тоже `.length`. Запас 596 на шапку; имя адресата и принципы (≈250, `campaign.story.ts:512`) могут превысить. **Усечение по Р-7 нужно, средняя.** Решает тест CH-01 в Ф3 (`runners/u7-bot/src/ui/open-school-bot-views.test.ts:14`): пример `rewrite` с текстом 3500 и длинным именем; N — константа представления | не нужен |
| г | Черновик после `/start` и возврата — дефект `dmg-ui`? | **Не дефект, высокая.** Черновик привязан к номеру живого экрана (`conversation-input.ts:48`); `open`/`enter` дают новый номер (`conversation-screens.ts:376`); текст после `/start` — старому (`update-routes.ts:51-52`); нажатие кнопки беседы ставит якорь `hold` (`runners/u7-bot/src/bridge/bot-dispatcher.ts:68-91`). Кнопки «полуживого» экрана после `/start` — строка «чего мост не воспроизводит» (Р-4). Критерий 7 — e2e в Ф5 | не нужен |

## Решения брифа

- **П-1. Спайк сужен до б.** Клон `dmg-ui` `v0.11.0` в scratchpad, временный файл рядом с `packages/chat-ui/src/conversation/conversation-input.test.ts` (внутренние `Conversation`, `MemoryMessenger`). Стенд — копия `worldOf` (`conversation-input.test.ts:217`). Свой `ScreenDef`: `params` — `campaignId`, `recipientId`; `primary: 'write'`; действие `write`: `input` — `text` 10–3500, `uc` — локальный command, `command` собирает вход. Проверки: б1 — текст без черновика сразу вызывает UC со всеми полями; б2 — 9 знаков: заметка и «Введите: …», вызовов нет; б3 — кнопки вопроса и гашение прежнего сообщения; б4 — следующий верный текст: один вызов с прежними params; б5 — `cancel`: «Ввод отменён.» и вид экрана; б6 — отвергнутый текст в `snapshot().draft.values`, нет в логе.
- **П-2. Вход `text` у `createReview` = `ReviewState.entries.text`** (D-39, D-86: `F.sensitive` один раз в state). Образец — `create-task.uc.ts` учебного модуля. Поле уже с `F.sensitive` и пределами (`review.state.ts:12-16,45-47`) — Р-10 без новой схемы.
- **П-3. `validText`, `ValidTextCtx`, `TEXT_INVALID` удаляются.** Вход проверяется до `load` и правил (`node_modules/dmg-core/docs/reference/errors-result.md:60`) — после П-2 правило недостижимо; числа в подписи ошибки — второй источник (`review.errors.ts:38`). Потребителей кода `REVIEW_TEXT_INVALID` нет; длина вне пределов — базовая `INPUT_VALIDATION`.
- **П-4. `visible: true` четырёх UC — в Ф3, вместе с экранами** (UI-11 / UI-12; урок `courses`). Потребители Ф3: хаб — `getMyCampaigns`, кампания — `getCampaignRecipients`, ввод — `getMyReview` и `createReview`.
- **П-5. Пределы — одно число.** `contract.ts` экспортирует `REVIEW_TEXT_MIN_LENGTH`/`MAX_LENGTH` из `review/review.constants.ts` (комментарий «Кто: описание UI, ввод отзыва. Зачем: пределы поля и тексты»); повторный экспорт из `review.state.ts:9` убирается; `review/index.ts:2` остаётся (ARC-04).
- **П-6 (тактика, Ф5; после б3/б5).** `/cancel` при якоре моста — беседе, как `/link` (`update-routes.ts:70`).
- **П-7 (Ф3).** Поле `text` действия — своя схема в описании UI: пределы из контракта, тексты отказа в духе старых (`campaign.story.ts:91,96`), `F.sensitive`, без `examples` (UI-26). Текст отказа не повторяет введённое (3501 + вопрос > 4096).
- **П-8. Указатель у `listMyReviews`** — JSDoc `list-my-reviews.uc.ts:5-9` → `conductor/roadmap/my-profile.md`; заготовку (заголовок и «S08 — Ф6») кладёт оркестратор в коммит Ф2.

## Шаги

**Ф1.** Оркестратор: тест б1–б6 в клоне, затем удалить; вывод — в «Прототип».

**Ф2.**
1. `dmg-test-designer` (Sonnet), red: `backend/peer-review/src/review/uc/create-review.uc.test.ts` — один `it.each`: 9 и 3501 → `INPUT_VALIDATION`, `reviews.saved` пуст, событий нет; 10 и 3500 → ok; длины из констант контракта (`@u7-scl/domain/peer-review/contract`). Переименовать `describe` «порядок правил: окно → адресат» (`:128`) и шапку (`:25`). Тест экспорта не нужен (TST-09).
2. `dmg-domain-author` (Opus): П-2, П-3, П-5, П-8; удалить `Loaded.text` и `text` в `load` бэкенда (`create-review.uc.ts:19,27,50,68`); JSDoc `create-review.uc.ts:10-16`, `review.rules.ts:84-85`; удалить тесты по таблице; `check`, `graph` — убывание объяснить.
3. `dmg-reviewer` (Opus).

## Было → станет (Ф2)

| Было | Станет |
|---|---|
| Константы в `review.constants.ts`; экспорт `review/index.ts` и повторно `review.state.ts:9`; в `contract.ts` нет | Экспорт — `contract.ts` и `review/index.ts` |
| `createReview.input.text` — `F.sensitive(string)` без пределов | `ReviewState.entries.text` (10–3500) |
| `rules: [windowOpen, recipientAllowed, validText]` | `[windowOpen, recipientAllowed]` |
| `ReviewErrors.TEXT_INVALID` | Нет; базовая `INPUT_VALIDATION` |
| `validText`, `ValidTextCtx` | Удалены |
| `Loaded.text` в бэкенде | Удалён |
| `listMyReviews` без указателя | Указатель на `my-profile.md` |

### Судьба тестов (TST-08)

| Тест | Что защищал | Где покрыто / почему не нужен |
|---|---|---|
| `review.rules.test.ts:95-117` `validText` (2 `it`, 4 случая) | Границы, payload | Правила нет (П-3); границы — новый `it.each` бэкенда; payload отменён с ошибкой |
| `platform/domain/.../review/uc/create-review.uc.test.ts` (1 тест) | Список правил Def | Тавтология (TST-09); порядок окно → адресат — бэкенд `create-review.uc.test.ts:129` |
| `review.state.test.ts:74-103` «длина текста» (3 теста) | Пределы схемы, тексты valibot | Поведение схемы (TST-09); та же схема на входе UC — новый `it.each`; тексты домена человеку не показываются (П-7) |
| `review.sensitive.test.ts:14-17` | `F.sensitive` на входе | **Остаётся** |

## Сохраняемое поведение

- Длина вне 10–3500: было `REVIEW_TEXT_INVALID` (`validation`), станет `INPUT_VALIDATION` (`validation`). Перехватов кода нет.
- Порядок: право → окно → адресат; длина — схемой, раньше всех.
- Маскирование текста в логе: `runners/assembly/tests/u7-app.oplog.test.ts:225-258`.
- Тесты состава модуля: `peer-review.module.test.ts:43-60` (не меняется); `review.rules.test.ts:29` (правится); `review.sensitive.test.ts:13`; `open-school.app.test.ts:12`, `data-dir-audit.test.ts:23`, `scripts/open-school.graph.test.ts:36-87` (S07 — второй читатель `listScopeReviews`, для Ф4); `campaign.story.test.ts:98,105` (не ломается). Тестов на `visible` в проекте нет.

## Критерии приёмки

**Ф1:** ответы а–г с причиной; решение по Ф2б; П-6 подтверждён или отменён; код спайка удалён, `git status` чист.

**Ф2:** `CI=true bun test platform/domain/src/peer-review backend/peer-review` зелёный; `grep -rn "validText\|TEXT_INVALID\|ValidTextCtx" platform backend` пуст; `contract.ts` экспортирует обе константы; `create-review.uc.ts` берёт `ReviewState.entries.text`; повторного экспорта из state нет; удалённые тесты — строками в `summary.md`; `visible` не менялся; указатель на месте; `check`, `arch:check`, `dmg:check`, `graph` зелёные.

## Правила

- **Ф2:** DOM-01, D-39, D-86, ERR-02, ERR-04, ERR-05, MAN-02, ARC-04, API-01, CODE-04, TST-03, TST-04, TST-06, TST-08, TST-09.
- **Ф1 и вход в Ф3:** D-UI-47, D-UI-100 (`limitsText`, `fieldHint`), UI-11, UI-12, UI-14, UI-16, UI-19, UI-26, UI-27, CH-01, D-OS-7.

## Расхождения spec и плана с кодом

1. ФР-3 «переспрос без потери контекста» — переспрос отдельным сообщением без кнопок, экран гаснет; `/cancel` в мосту — старому (П-6). Старое поведение: заметка, экран живой (`peer-review-campaign.e2e.test.ts:638-649`).
2. Р-10 — пределы уже в state; новая схема не нужна (П-2).
3. Spec ссылается на ERR-07 «текст в логе» — в `dmg-core` ERR-07 про незамалчивание сбоя; по смыслу D-86 и D-UI-47.
4. Р-11 — импортов тест-кита 15 (ещё `questionnaire-dmg.test-kit.ts`) — для Ф6.
5. План Ф2 «`visible`» — в Ф3 (П-4).
6. Остальное (события `peer-review.review-campaign.created` с `subjectId`/`mentorId`, `peer-review.review.created` с `recipientId`/`authorId`/`scopeId`, классы, файлы, `Routes.peerReview` `routes.ts:57`, кнопка `view-stream.story.ts:463`, опция `create-ui-app.ts:35`, 6 e2e) — совпадает.

## Риски и заметки для следующих брифов

- Снимок беседы хранит текст отзыва: текущий — в сообщении места (`conversation-snapshot.ts:143`), отвергнутый — в `draft.values` (`data/conversations/`, бэкап) — для аудита Ф3/Ф5 и `dmg-data-keeper`.
- Telegram режет вставку > 4096 на два сообщения: первое отвергается, хвост сохраняется отзывом — так было и раньше; строка «чего мост не воспроизводит».
- `school-reviews.screen.ts` копирует список `StudentOutcome` (контракт отдаёт только тип). Нужны схемы исхода и роли автора для Ф3/Ф4 — правка домена; решить в брифе Ф3.
- Сомнение (Р-7, усечение): альтернатива — два сообщения (полный текст + шапка с кнопками, D-UI-50). Оставляем Р-7, переиграть дёшево в Ф3.
- Навигация: «поле из адреса + от человека» в гайдах `dmg-ui` не описано (`frontend-tasks-fields.md`) — только в коде (`screen-code.types.ts:116`, `task-card.scode.ts:36`). Хвост к пакету.

## Прототип

Спайк б (оркестратор, 2026-11-27): одноразовый тест в клоне `dmg-ui` `v0.11.0` рядом с `conversation-input.test.ts`, экран с `params` `campaignId`/`recipientId`, действие `write` (`primary`, поле `text` 10–3500, `F.sensitive`), UC — `AssignTaskUcDef` примера, `command` — из params; `MemoryMessenger.editing()`. Клон удалён.

| # | Ответ | Наблюдение |
|---|---|---|
| а | **да** (чтением, подтверждено б1/б4) | вход UC — из params; `done` получает `input.text` |
| б1 | **да** | текст без черновика сразу вызывает UC, params на месте |
| б2 | **да** | 7 и 3501 знак: «✍️ Отзыв — от 10 символов\n\nВведите: Отзыв\nПределы: от 10 до 3500 символов», вызовов UC нет; введённое не повторяется |
| б3 | **находка подтверждена** | вопрос — новое сообщение **без кнопок**; прежнее сообщение экрана (`Назад`, `Как писать отзыв`, `Написать`) — `retired` |
| б4 | **да** | следующий верный текст — один вызов с прежними params, экран показан заново |
| б5 | **да** | `cancel` → «Ввод отменён.» + экран с кнопками, черновик снят |
| б6 | **да / риск** | отвергнутый текст лежит в `snapshot().draft.values` до ответа или отмены; в логе текста нет |
| в | нужно усечение (чтением) | проверка — тест CH-01 в Ф3 |
| г | **не дефект `dmg-ui`** (чтением) | критерий 7 — e2e Ф5 |

**Решения по итогу:**

- **Ф2б не нужна.** В чистом `dmg-ui` выход из вопроса есть (`cancel`), поведение корректно; беда только в мосту — `/cancel` уходит старому механизму. Вычеркнуть строкой в `summary.md`.
- **П-6 подтверждён:** в Ф5 `/cancel` при якоре моста — беседе (как `/link`).
- Кнопка «Отмена» у вопроса обязательного поля — идея к пакету (UX), не дефект: хвост в `discussion.md` `dmg-ui`.
- Текст в `draft.values` снимка — для `dmg-data-keeper` (Ф6) и аудита Ф3.
