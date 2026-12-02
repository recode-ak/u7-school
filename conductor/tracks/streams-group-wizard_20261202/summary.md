# Итог: `streams-group-wizard_20261202` — мастер создания потока и группа студентов школы

**Цель:** ментор создаёт поток коротким мастером на форме `dmg-ui`; группа студентов одна на школу, поток — тема в ней; вход по заявке с основанием, исключение по последнему основанию, удаление темы завершённого потока по сроку; решения по группе — организаторы школы. **Итог:** трек в работе.

## Базовая линия (2026-12-02)

| Где | Проверка | Значение |
|---|---|---|
| u7-school `f358d76` | `bun run check`, `CI=true bun test` | 4352 pass / 0 fail, 147 снимков, 401 файл |
| u7-school | `bun run graph` | узлов — 335, рёбер — 526, внешних ссылок — 0 |
| `dmg-ui` `60b94e3` | версия, `git describe` | `0.12.0`, `v0.12.0-1-g60b94e3` |
| `dmg-ui` | `bun run check` | 7099 pass / 0 fail, 22 снимка, 339 файлов; `docs --check` — 46 документов, нарушений нет |
| `dmg-ui` | `bun run smoke git+file://…#v0.12.0` | ok, 13 входов, `tsc` зелёный |
| `dmg-core` | `git describe` | `v0.11.0` |

## Пилот ролей

| Фаза | Шаг | Роль, модель | Отклонение |
|---|---|---|---|
| Ф1 | бриф | `dmg-tech-lead` Sonnet | принят; В-1, В-2 — решены по Р-8, Р-9 spec, В-3 — в Ф8 |
| Ф1 | red | `dmg-test-designer` Sonnet | ~46 тестов, 20 red; п. 7 «одно сообщение» — на уровне сборки (доставка — в раннере) |
| Ф1 | реализация | `migrator` flash — $0.24, 164 хода | 0 эскалаций; попутно — мёртвый импорт `KbButton` |
| Ф1 | ревью, аудит | `dmg-reviewer` Opus, `dmg-security-auditor` Opus | `error` нет; 5 warn ревью + 1 warn аудита |
| Ф1 | правки ревью | `migrator` flash — $0.12, 67 ходов | эскалация: `arch:check` красный из-за Корня новой записи `C-DEBT-65` (ошибка оркестратора) — исправлено; ссылку трека в `school.md` автор снял ради grep — возвращена |
| Ф2 | бриф | `dmg-tech-lead` Sonnet, `dmg-ux` flash — $0.12 | приёмка П-1…П-10; П-5 — решение Нурболата (правка всех полей, две кнопки) |
| Ф2 | red | `dmg-test-designer` Sonnet `high` | правил фикстуры, отданные авторам (без них red не собирался) — принято |
| Ф2 | домен + прикладной | `dmg-api-author` flash — $0.24 + $0.03 (`visible`) | `SchoolDay.momentOf` с `throw` — снят по ревью |
| Ф2 | UI | `dmg-ui-author` Sonnet | эскалация UI-12 (`visible: false` у трёх UC — пропуск брифа); новая `entries.newStream` ради достижимости графа |
| Ф2 | удаление | `migrator` flash — $0.11 | 0 эскалаций |
| Ф2 | ревью, аудит | `dmg-reviewer` Opus `high`, `dmg-security-auditor` Opus | `error` нет; 6 warn ревью + 2 warn аудита — все исправлены |
| Ф2 | правки ревью | `dmg-api-author` flash — $0.17, `dmg-ui-author` Sonnet | 0 эскалаций |

## Расход DeepSeek

| Фаза | flash, $ |
|---|---|
| Ф1 | 0.36 (реализация 0.24, правки 0.12) |
| Ф2 | 0.67 (ux 0.12, домен+прикладной 0.27, удаление 0.11, правки 0.17) |

## Удалённые и переписанные тесты (TST-08)

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| Ф1: `invariants.test.ts` `MENTOR_ROLE_MISMATCH` + инвариант миров | ментор потока в мире обязан иметь роль MENTOR | роль записи — не право (Р-8); «ментор неизвестен» — `STREAM_MENTOR_NOT_FOUND` |
| Ф1: `world-check.test.ts` «несколько нарушений» | два инварианта сразу | переписан на `STREAM_MENTOR_NOT_FOUND` + `CAMPAIGN_WINDOW_INVALID` |
| Ф1: `stream.policy.test.ts` `canCreate` «ментор (роль) — allowed» | роль MENTOR как право создания | «ментор школы — allowed» + «MENTOR вне списка — denied» |
| Ф1: `module.policy.test.ts` `canReadStepBody` «ментор (роль) — allowed» | роль MENTOR как право на тело шага | «ментор школы» / «MENTOR вне списка — denied» / «организатор — denied» |
| Ф1: `student.policy.test.ts` ×4 `who(…,'MENTOR')` | права ментора потока | субъект GUEST по uuid — проверка та же (политика смотрит `mentorId`) |
| Ф1: `list-stream-group-recipients.uc.test.ts` «оба», «ментор = организатор», «пусто» | правила получателей | `stream-group-recipients.dqs.test.ts`; за UC — чтение потока, организаторы из зависимости, отказ не-system |
| Ф1: `u7-app.school.test.ts` «разные люди — два сообщения», «организаторы порта — источник» | сочетание списков, порт | DQS; тест «порт school переопределяет…» и UC-тест; сквозной «одно сообщение» оставлен |
| Ф1: `u7-caller-resolver.school.test.ts` организатор и `resolveByTelegramId` через `U7App` | выжимка в обоих входах | `school-roster.test.ts`; тест с подменой api на оба входа — в `u7-caller-resolver.test.ts` |
| Ф1: `school-roster.test.ts` «менторы в организаторы не попадают», «пустые списки» | границы списков | `toEqual` теста `organizerIds` и «посторонний — без ролей» |
| Ф2: `create-stream.test.ts` (52) и файл старого мастера | выбор модуля, шаги диалога, разбор даты, поля группы, превью, `confirm` → UC, `/cancel` | `stream-module-pick`/`stream-create.scode.test.ts`, `school-day.test.ts`, `stream.rules.test.ts`, `stream.input.test.ts`, `create-stream.uc.test.ts`, e2e `streams-create`; поля группы и превью отменены (Р-3, Р-15); устройство старого диалога — ядро формы `dmg-ui` |
| Ф2: `mentor-management.e2e` «полный цикл», «отмена», P4-38, P4-48, P4-50 | старый мастер сквозной, «нет модулей», неверная дата, устаревший `confirm` | e2e `streams-create`, `stream-module-pick.scode.test.ts` (ТЕКСТ-3), `stream-create.scode.test.ts`; контекст старого диалога отменён |
| Ф2: `admin.e2e` P5-12 | ADMIN — отказ создания | e2e `streams-create` (ADMIN вне списка — отказ UC) |
| Ф2: `transport.e2e` P1-53, `questionnaire-ux.e2e` «чужой флоу» | уведомление и переход при ожидающем вводе | переписаны на `tests/helpers/waiting-input.story.ts` — предмет сохранён |
| Ф2: `create-stream.test.ts` `confirm` «…T23:59 → 18:59Z», «дата без времени → полночь» | перевод «дата+время → момент» | `school-day.test.ts`, `create-stream.uc.test.ts` |
| Ф2: `stream.errors.test.ts` «коды с префиксом агрегата» | префикс `STREAM_*` | поведение `ErrorDef` фреймворка |
| Ф2: `stream.policy.test.ts` `canEdit` × 4 статуса | право не зависит от статуса | один случай; зависимость от статуса — `stream.ar.can.test.ts` |
| Ф2: `open-school-bot.preview.test.ts` «строка старта без времени» | формат старта | `stream-card.view.test.ts`, снимок примеров, e2e |

## Решения без ответа (Автопилот, п. 8)

| Вопрос | Варианты | Выбран и почему | Как переиграть |
|---|---|---|---|

## Хвосты приёмки — к разбору в конце трека

| Фаза | Пункт | Куда предлагается |
|---|---|---|
| Ф2 | `getStream` отдаёт и `startDate`, и `startDay` — убрать `startDate` из выхода, когда уйдут читатели (киты курсов и отзывов, карточка курсов) | Ф8 или долг |
| Ф2 | `getStream` отдаёт `telegramGroupInvite` (`F.sensitive`) любому, в т. ч. гостю (давно, вне diff) | Ф8 вместе с удалением `telegramGroup*` |
| Ф2 | текст `INPUT_VALIDATION` несёт присланное значение, в т. ч. в поле `F.sensitive` (ответ и oplog) | `discussion.md` `dmg-core` |
| Ф2 | grit DOM-12 срабатывает на поле формы `dmg-ui` вида `date` (`v.isoDate`) — каждое требует `biome-ignore` | `discussion.md` `dmg-core`/`dmg-ui` |
| Ф2 | ID брифа (`П-n`, `Р-n`) в рабочем коде — ловить машинно, как `TR-NN` (CODE-04) | проверка проекта |
| Ф2 | ID брифов прежних треков в старых тестах (`abandonment-recipients.dqs.test.ts:7`, `get-active-student.uc.test.ts:71`, `snapshot-draft-compat.test.ts:33`, `streams-enroll.e2e.test.ts:311`, `peer-review-bridge.e2e.test.ts`, `frontend/streams` — `enroll-in-stream`, `program-tree`, `step-body`) | мелкая правка |
| Ф2 | `mdInlineCode` (`runners/u7-bot/src/shared/markdown.ts`) без прод-вызовов после удаления мастера | мелкая правка |
