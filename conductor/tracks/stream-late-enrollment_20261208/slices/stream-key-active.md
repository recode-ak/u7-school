# Бриф среза: stream-key-active (Фаза 2 — кодовое слово в идущем потоке)

**Назначение:** постановка среза Ф2 трека `stream-late-enrollment_20261208`: замок `ENROLLMENT_FIELDS` ставится на каждое поле отдельно, а не на набор полей. Слово правится в идущем потоке, дата старта после запуска заперта. Читают `dmg-test-designer`, `dmg-domain-author`, `dmg-ui-author`, `dmg-reviewer`.

Spec — ФР-1б, критерий 3, часть критерия 7 (снимок правки слова) ([spec](../spec.md)). Режим — «По образцу», один круг.

## Границы

- Домен `platform/domain/src/stream/stream/`:
  - `stream.ar.ts`: `ENROLLMENT_FIELDS` (:162), `EditReject` (:186), `isEnrollmentField` (:244), `isEnrollmentEditable` (:357), `edit` (:683–708);
  - `stream.errors.ts` (:85), `uc/edit-stream.uc.ts` (`errors`, :79), `uc/get-stream.uc.ts` (описание `canEditEnrollment`, :51);
  - тесты: `stream.ar.test.ts` (блок :565–690, «момент смены слова» :447–520), `stream.ar.can.test.ts`, `stream.errors.test.ts` (:14).
- Backend `backend/stream/src/stream/uc/`: `get-stream.uc.ts` (:74), `edit-stream.uc.test.ts` (:340–400), `get-stream.flags.uc.test.ts`.
- `platform/ui/src/streams/`: `view-stream/stream-edit.screen.ts` (формы, `catches`, примеры), `shared/stream-data.ts` (описание `canEditEnrollment`, :99); `view-stream/view-stream.story.ts` — проверить ссылки на форму.
- Frontend `frontend/streams/`: `logic/src/view-stream/stream-edit.scode.ts` и тест, `logic/src/streams-world.test-kit.ts`, `chat/src/view-stream/stream-edit.view.ts` (`WHAT`) и тест.
- Снимок `runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap` (`streamEdit enrolling`, `streamEdit started`) — пересоздаётся `bun test -u` после правки экрана.
- `docs/state/**` — только регенерацией.
- Не трогать: `dmg-core`, `dmg-ui`, `data/`, формат `StreamState`, `student.rules.ts`, `student.ar.ts`, `frontend/{learning,peer-review,mentoring,courses}` (форма вывода `GetStreamUcDef` не меняется).

## Решения

1. **Замок по полю.** Вместо `ENROLLMENT_FIELDS` — два замка: `startDate` правится только в наборе, `enrollmentKey` — в наборе и в идущем потоке (`enrollment` | `active`). `edit` проверяет изменённые поля по порядку: сначала дату, затем слово. Методы Ar: `isStartEditable()` (бывший `isEnrollmentEditable()`, набор) и `isEnrollmentKeyEditable()` (набор, идёт).
2. **Код `ENROLLMENT_FIELDS_LOCKED` не меняется**: на нём завязаны UC, экран, scode, три теста, `docs/state`. Текст — «Набор закрыт — дату старта больше не поменять», `description` — только о дате.
3. **Слово в `completed` — новая ошибка `ENROLLMENT_KEY_CLOSED`** (kind `conflict`): «Поток завершён — кодовое слово больше не меняют». Она входит в `EditReject`, `EditStreamUcDef.errors` и `catches` экрана. Общий текст в `ENROLLMENT_FIELDS_LOCKED` противоречит ФР-1б.
4. **`archived`** — как сейчас: любое присланное поле → `ARCHIVED_READONLY`, даже прежнее значение; эта проверка раньше замков.
5. **`completed`:** тексты правятся; дата → `ENROLLMENT_FIELDS_LOCKED`; слово → `ENROLLMENT_KEY_CLOSED`; прежнее значение → `unchanged`.
6. **Сброс счёта попыток уже работает**: `draft.enrollmentKeyChangedAt = at` (`stream.ar.ts:303`) ставится при смене и снятии слова в любом статусе; читает `StudentRules.attemptsAvailable` (`student.rules.ts:67`). Кода не нужно — тесты на `active`.
7. **Снятие слова в `active` безопасно до Ф3**: `enrollStudent` в `active` отказывает `ENROLLMENT_CLOSED` (`streamEnrolling`) раньше сверки слова.
8. **Контракт `getStream` не растёт.** `canEditEnrollment` теперь значит «слово правится»: `canEdit && stream.isEnrollmentKeyEditable()` (`get-stream.uc.ts:74`). Описания в `get-stream.uc.ts` и `stream-data.ts` обновляются. Дата доступна при `canEditEnrollment && isEnrolling`; `isEnrolling` уже есть в выводе `GetStreamUcDef`, в данные `StreamEditScreenDef` добавляется поле `isEnrolling`. Карточка потока (`canEditDescription || canEditEnrollment`) не меняется. Новый флаг `canEditEnrollmentKey` отклонён: он потребовал бы правки test-kit четырёх чужих frontend-модулей.
9. **Экран — две формы вместо `editEnrollment`** (решение оркестратора; вариант «форма набора + отдельная форма слова» отклонён: поле слова было бы в двух формах):
   - `editStart` «✏️ Дата старта» (`startDate`) — при `canEditEnrollment && isEnrolling`; иначе при `canEditDescription` — `disabled(ENROLLMENT_FIELDS_LOCKED.label)`; иначе скрыта;
   - `editKey` «✏️ Кодовое слово» (`enrollmentKey`) — при `canEditEnrollment`; иначе при `canEditDescription` (то есть `completed`) — `disabled(ENROLLMENT_KEY_CLOSED.label)`; иначе скрыта.
   Обе формы несут `expectedVersion`. `defaults` и `editing` в `stream-edit.scode.ts` правятся под новые имена, `catches` перечисляет обе ошибки. `WHAT` в `StreamEditView`: «дата старта — пока идёт набор», «слово — пока поток идёт». В `examples` экрана добавить пример `completed` (форма слова отключена с причиной).
10. **Авторы:** домен, ошибки, описание UC, `get-stream.uc.ts`, `stream-data.ts` — `dmg-domain-author` (Sonnet); экран, scode, view, test-kit, снимок — `dmg-ui-author` (Sonnet). `dmg-api-author` не нужен.

## Шаги

- **`dmg-test-designer` (red)** — запустить, убедиться, что падают:
  - Ar `active`: смена слова → `changed`; очистка → `changed`, ключа нет в `snapshot`; `startDate` → `ENROLLMENT_FIELDS_LOCKED`, состояние не меняется; текст вместе с новой датой — отказ целиком; текст с прежними датой и словом → `changed`.
  - Ar `active`: смена и снятие слова ставят `enrollmentKeyChangedAt`, то же слово — нет.
  - Ar `completed`: смена и очистка слова → `ENROLLMENT_KEY_CLOSED`, момент не ставится; дата → `ENROLLMENT_FIELDS_LOCKED`; тексты правятся.
  - Ar `archived`: дата, слово, очистка → `ARCHIVED_READONLY` (оставить).
  - `stream.ar.can.test.ts`: `isStartEditable`, `isEnrollmentKeyEditable` по статусам.
  - `stream.errors.test.ts`: `ENROLLMENT_KEY_CLOSED`, новый текст `ENROLLMENT_FIELDS_LOCKED`.
  - UC `editStream`: `active` — смена и очистка слова записаны, дата — отказ; `completed` — слово отказ; `archived` — как сейчас; отказ ничего не пишет.
  - UC `getStream` (`get-stream.flags.uc.test.ts`): `canEditEnrollment` — `enrollment` и `active` да, `completed` и `archived` нет.
  - `stream-edit.scode.test.ts`: в `active` форма слова доступна, даты — `disabled` с `ENROLLMENT_FIELDS_LOCKED`; в `completed` форма слова `disabled` с `ENROLLMENT_KEY_CLOSED`; в наборе обе доступны; `act` слова в `active` уходит в `EditStreamUcDef` с `enrollmentKey` и `expectedVersion`; отказы `ENROLLMENT_FIELDS_LOCKED`, `ENROLLMENT_KEY_CLOSED`, `ARCHIVED_READONLY` перехвачены.
  - Снимки экрана — работа `dmg-ui-author` (пересоздаются после правки).
- **`dmg-domain-author`:** `stream.ar.ts` (замок по полю, `EditReject`, `edit`, комментарий над `edit`), `stream.errors.ts`, `edit-stream.uc.ts`, `get-stream.uc.ts` (домен и backend), `stream-data.ts` (описание поля); `bun run scripts/agent-gate.ts`.
- **`dmg-ui-author`:** `stream-edit.screen.ts` (две формы, `isEnrolling`, `catches`, примеры, в том числе `completed`), `stream-edit.scode.ts`, `stream-edit.view.ts`, `streams-world.test-kit.ts`, снимок; `bun run scripts/agent-gate.ts`.

## Было → станет

| Было | Станет |
|---|---|
| `ENROLLMENT_FIELDS` — дата и слово только в наборе | Дата — в наборе; слово — в наборе и идущем потоке |
| `isEnrollmentEditable()` = `isEnrolling()` | `isStartEditable()` и `isEnrollmentKeyEditable()` |
| Слово в `active`/`completed` → `ENROLLMENT_FIELDS_LOCKED` «дату старта и кодовое слово…» | `active` — правится; `completed` — `ENROLLMENT_KEY_CLOSED`; дата — `ENROLLMENT_FIELDS_LOCKED` «дату старта больше не поменять» |
| `canEditEnrollment` = право и набор | = право и (набор или идёт) |
| Форма «✏️ Набор» (дата и слово), после старта отключена | «✏️ Дата старта» и «✏️ Кодовое слово»; слово в `active` доступно |
| Снимок `started`: `[✏️ Описание] [⬅️ К потоку] [🚫 ✏️ Набор]` | `[✏️ Описание] [✏️ Кодовое слово] [⬅️ К потоку] [🚫 ✏️ Дата старта]` (порядок — по выводу) |

## Сохраняемое поведение

- Порядок проверок `edit`: пустая правка → `unchanged`; `archived` → `ARCHIVED_READONLY`; затем изменённые поля; прежние значения → `unchanged`; отказ по замку отменяет и тексты той же правки.
- `START_IN_PAST`; `null` очищает слово; `enrollmentKeyChangedAt` — граница счёта попыток.
- Тексты правятся в `active` и `completed`; карточка потока и показ слова ментору не меняются; test-kit чужих frontend-модулей (`canEditEnrollment: false`) не меняются.
- Пересмотр тестов целиком (TST-08): `stream.ar.test.ts` (блок «инвариант статус × поле» — `describe.each(['active','completed'])` распадается по статусам; тест «отказ правки (слово после старта) момент не ставит» (:518) удаляется — поведение отменено, покрыто новыми тестами `enrollmentKeyChangedAt` в `active` и отказом в `completed`), `stream.ar.can.test.ts`, `stream.errors.test.ts`, `edit-stream.uc.test.ts`, `get-stream.flags.uc.test.ts`, `stream-edit.scode.test.ts`, `stream-edit.view.test.ts`, `open-school-bot.preview.test.ts`. Тесты карточки (`stream-card.*`) не меняются.

## Живые записи

Формат `StreamState` не меняется (`enrollmentKey`, `enrollmentKeyChangedAt` — `stream.state.ts:126`); `dmg-data-keeper` не нужен.

## Правила

DOM-* (инвариант внутри `StreamAr`); TST-08, TST-05; CODE-04 (комментарий над `edit` — замок по полю); `process/rules.md` — классы с API; UI — `node_modules/dmg-ui/docs/process.md` § 3.

## Критерии приёмки

- Ar и UC: слово меняется и убирается в `active`; смена и снятие ставят `enrollmentKeyChangedAt`.
- Дата в `active` и `completed` → `ENROLLMENT_FIELDS_LOCKED` с текстом только о дате; слово в `completed` → `ENROLLMENT_KEY_CLOSED`; `archived` → `ARCHIVED_READONLY`.
- Экран: в `active` форма слова доступна, даты — отключена с причиной; снимки `streamEdit` обновлены, пример `completed` есть.
- Удалённые тесты — строкой «что защищал → где покрыто» в `summary.md`.
- Форма вывода `getStream` не меняется; `bun run check` и `agent-gate` зелёные.

## Отчёты

### Red — `dmg-test-designer` (Sonnet)

27 red: `stream.ar.can.test.ts` — 8 (`isStartEditable`, `isEnrollmentKeyEditable` по статусам); `stream.ar.test.ts` — 9 (`active`: смена, очистка, текст со словом, `enrollmentKeyChangedAt`; `completed`: `ENROLLMENT_KEY_CLOSED`); `stream.errors.test.ts` — 2; `edit-stream.uc.test.ts` — 5; `get-stream.flags.uc.test.ts` — 3; `stream-edit.scode.test.ts` — 17 из 21 (формы `editStart`, `editKey`). Порядок форм сверяется множеством имён; подсказки форм не проверяются. Удалены (поведение отменено): «слово после старта момент не ставит» и строки «слово → `ENROLLMENT_FIELDS_LOCKED`» в `active`/`completed` (Ar и UC) — покрыты блоками `active` и `completed`; тесты формы `editEnrollment` — заменены тестами `editStart`/`editKey`. Вне границ red, правит `dmg-ui-author`: `runners/u7-bot/tests/e2e/streams-create.e2e.test.ts:243` («✏️ Набор»), `stream-edit.view.test.ts:27` (`WHAT`), `stream-card.scode.test.ts:969` (`not.toContain('editEnrollment')` — перевести на новые имена).

### Green домен — `dmg-domain-author` (Sonnet)

`StreamAr`: `isStartEditable()`, `isEnrollmentKeyEditable()`; `edit` — пустая правка, `archived`, изменённые поля, замок даты, замок слова; `ENROLLMENT_FIELDS` осталась для `touchedFields`. `ENROLLMENT_KEY_CLOSED` в `stream.errors.ts`, `EditReject`, `EditStreamUcDef.errors` (описание UC общее — не менялось). `getStream`: `canEditEnrollment = canEdit && isEnrollmentKeyEditable()`, описания поля в Def и `stream-data.ts`. Тесты не менялись; домен и backend — 1752 pass / 0 fail (проверено оркестратором).

### Green UI — `dmg-ui-author` (Sonnet)

`stream-edit.screen.ts`: формы `editStart`, `editKey`, поле `isEnrolling`, `catches` с `ENROLLMENT_KEY_CLOSED`, примеры `started` (`isEnrolling: false`) и новый `completed` (строка в `open-school-bot.preview.test.ts`). `stream-edit.scode.ts`: `actions`, `availability`, `load`, `defaults`, `editing`. `WHAT` — две строки («Дата старта: пока идёт набор.», «Кодовое слово: пока поток идёт.»). Вне границ: `stream-card.scode.test.ts:969` — проверка новых имён; `streams-create.e2e.test.ts` — переведён на «✏️ Дата старта» (форма из одного поля отправляется без итога); `docs/architecture/ui-module.md` — описание действий `streamEdit`. В red-тесте `stream-edit.scode.test.ts:87` — `as const` для `tsc`, поведение не менялось. Снимок: изменились только `streamEdit` (+16/−4). Гейт оркестратора зелёный; `docs:gen`; `check` — 6443 pass / 0 fail. Коммит 142ea12.

### Ревью — `dmg-reviewer` (Sonnet)

0 error, 0 major, 7 minor. Исправлено (31031ae): комментарий над замком устарел — константа переименована в `ENROLLMENT_GATED_FIELDS`, комментарий о замке по статусу (CODE-04); `stream-edit.scode.test.ts` — шапка «три формы», дубль «идёт набор: формы доступны» удалён (покрыт «набор, право есть: все формы доступны»), два `act` по `editKey` слиты в `test.each` (набор и идущий поток), негативный ассерт отменённого `editEnrollment` удалён, `KEY_CLOSED` — константа (TST-08). Правка `docs/architecture/ui-module.md` вне брифа — принята (описание действий `streamEdit` обязано совпадать с экраном). E2e `streams-create` — поведение не потеряно. Вопросы: `CHANGELOG` `[Unreleased]` — пишется при релизе; безопасность снятия слова в `active` (решение 7) опирается на `ENROLLMENT_CLOSED` в `enrollStudent` — перепроверить в Ф3, где это правило меняется. `check` — 6442 pass / 0 fail.
