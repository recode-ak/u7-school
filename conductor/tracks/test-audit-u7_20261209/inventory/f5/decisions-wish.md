# Решения Ф5 · wish
Тестов до → после: 92 → 68 (`CI=true bun test ./backend/wish`; в том числе Ф3-файл `infra/wish.json-repo.test.ts` — не тронут, кроме `sample`). Домен: `CI=true bun test ./platform/domain/src/wish` — 82 pass, 0 fail (−1: тест удалённого `WishAr.create`). biome и `tsc --noEmit` (`backend/wish`, `platform/domain`) чисты; `bun run docs:gen --check` — расхождений нет.

Прод-код: удалён только мёртвый экспорт `WishAr.create` (Б-13, ниже). Файл-помощник тестов `er/er.fixture.ts` (`trackHandling`, нужен был только тестам `subscribe`) удалён.

## Мутации
Прогон: `CI=true bun test ./platform/domain/src/wish ./backend/wish`; мутация домена — под `flock /tmp/claude-1000/tau7-f5-mutation.lock`, мутация+прогон+откат одной командой. «До» — на исходных тестах (снято до правок), «после» — на новых. `git status` после — только тесты и `wish.ar.ts` (правка Б-13).

| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| M1 | `wish.ar.ts`: `isFulfilledBy` — курс всегда реализован | домен `wish-fulfillment.dcs.test.ts` «реализует желания, цели которых курс признал…», «без ответа… ничего не реализует»; `wish.ar.test.ts` «вид цели важен…»; ER fulfill «курс не включает модуль — желание не меняется» | те же три теста домена |
| M2 | `wish.ar.ts`: `isFulfilledBy` — модуль всегда реализован | `wish.ar.test.ts` «вид цели важен…»; ER fulfill «другой модуль — желание не меняется» | `wish.ar.test.ts` «вид цели важен…» |
| M3 | `wish-invitation.dcs.ts`: `matched` без `isInvitedBy(targets)` | DCS `reachQuestion` «ничего не совпало — вопросов нет», `invite` «приглашает совпавших…»; ER invite «цель не совпала» ×2 | те же 2 DCS + ER «цель не совпала — желание не зовётся…» (оставлен) |
| M4 | `wish-invitation.dcs.ts`: `invite` без проверки `reach.stream?.exists` | DCS «потока нет — никого не зовём…»; ER «поток не найден — событий нет…» | DCS «потока нет — никого не зовём…» |
| M5 | `wish-invitation.dcs.ts`: без ветки «нет адреса → unreachable» | DCS «нет адреса — недостижимый userId (без повторов)…»; ER «у адресата нет telegramId…», «пользователь с несколькими желаниями без адреса…» | DCS «нет адреса…»; ER «у адресата нет telegramId…» (оставлен) |
| M6 | `wish-invitation.dcs.ts`: `break` после первого приглашённого | DCS «приглашает совпавших…»; ER «смешанные желания…», «несколько совпавших…», «у адресата нет telegramId…» | DCS «приглашает совпавших…»; ER «смешанные желания…», «у адресата нет telegramId…» |
| M7 | `wish-next-choice.dcs.ts`: «повторить» не требует места | DCS ««повторить» модуль вне опубликованных курсов…»; ER то же | DCS ««повторить» модуль вне опубликованных курсов…» |
| M8 | `wish-next-choice.dcs.ts`: без ветки «после последнего модуля» | DCS ««дальше» после последнего модуля…»; ER то же | DCS ««дальше» после последнего модуля…» |
| M9 | `wish-invitation.dcs.ts`: `unreachable` без дедупликации (`Set` → массив) | DCS «нет адреса — недостижимый userId (без повторов)…» (ER «одно предупреждение» — по смыслу) | DCS «нет адреса…» (ER-теста «одно предупреждение» нет) |
| R | `wish.ar.ts`: `alreadyExists(status)` → `'expressed'` | `WishRules.unique` «есть активное…»; UC create-course ×3 (it.each), create-module ×3 | `WishRules.unique` «есть активное…»; по одному `it` UC (проводка) |
| Q1 | `wish.ar.ts`: `ACTIVE_STATUSES` без `confirmed` | DQS `latest` ×2; UC create-module (строка `confirmed`) | DQS `latest` ×2; UC create-module «WISH_ALREADY_EXISTS при активном желании — со статусом существующего» (`confirmed`) |
| Q2 | `wish.ar.ts`: `ACTIVE_STATUSES` без `expressed` | DCS next-choice ×4, `unique` «цель-модуль», UC create-* (строки `expressed`) | DCS next-choice ×4, `unique`, ER next-choice ×2 |
| X | `wish.ar.ts`: `cancel.from` без `confirmed` | 0 (оба стороны) | 0 — `from` — объявление Def и снимок (Б-21, как в Ф4) |
| S1 | `wish.module.ts`: не регистрировать `confirmWish` | — | smoke «subscribe: questionnaire.completed…» |
| S2 | `wish.module.ts`: не регистрировать `createCourseWish` | — | smoke «dispatch: createCourseWish пишет желание на диск» |
| C2 | `confirm-wish.er.ts`: вместо `WishSelectionDqs.current` — `[0]` | — | ER confirm «среди завершённых желаний на ту же цель выбирает активное pending» (оставлен: проводка DQS в ER) |

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква) / почему не нужно |
|---|---|---|---|
| `er/fulfill-wish.er.test.ts`: «курс не включает модуль — желание не меняется» | Б-1 | ветка DCS: курс не признал | `wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал…» (`otherCourse` остаётся `confirmed`), `wish.ar.test.ts`: «вид цели важен…» (M1) |
| `er/fulfill-wish.er.test.ts`: «другой модуль — желание не меняется» | Б-1 | ветка DCS: модуль не совпал | `wish.ar.test.ts`: «вид цели важен: id курса среди модулей…» (M2) |
| `er/fulfill-wish.er.test.ts`: `it.each` «%s → fulfilled…», строка `expressed` | Б-1/Б-21 | реализация из второго статуса `from` | оставлена строка `confirmed` (одна, «confirmed → fulfilled на момент часов приложения»); перечень статусов — `from` `fulfill` в Def и снимке; `wish.ar.test.ts`: «expressed → fulfilled» |
| `er/fulfill-wish.er.test.ts`: «реагирует на stream.student.requestApproved из шины» | Б-7 (доставка шиной) | `subscribe` на второе событие | доставку держит smoke `wish.module.test.ts` «subscribe: …» (S1); список событий реакции — `on` в Def и снимок |
| `er/fulfill-wish.er.test.ts`: «реагирует на stream.student.enrolled из шины» | Б-7 | то же | smoke (S1); `testing.md` § 3, строка ER: «`subscribe` — у smoke модуля» |
| `er/invite-wishers.er.test.ts`: «исторический матчинг: желание на форк курса получает приглашение» | Б-6 | то же, что «курс начинается с модуля потока», id другой | идентичность курсов решает модуль курсов (`backend/course`); в ER нет ветки по форку — стаб отвечает по id |
| `er/invite-wishers.er.test.ts`: `it.each` «цель не совпала: %s», строка «другой модуль» | Б-1/Б-6 | ветка DCS: цель-модуль не совпала | DCS `reachQuestion` «ничего не совпало — вопросов нет» и `invite` «приглашает совпавших…» (M3); `wish.ar.test.ts`: «приглашается, если цель среди совпавших; вид цели важен» |
| `er/invite-wishers.er.test.ts`: «несколько совпавших желаний — событие каждому, один вызов потока и адресов» | Б-1 | цикл приглашений и батч без повторов | DCS «приглашает совпавших…» (M6), «есть совпавшие — вопрос о потоке и адресах их пользователей без повторов» |
| `er/invite-wishers.er.test.ts`: «поток не найден — событий нет, без ошибки и без предупреждения» | Б-1 | ветка DCS: потока нет | DCS «потока нет — никого не зовём и ничего не предупреждаем» (M4) |
| `er/invite-wishers.er.test.ts`: «пользователь с несколькими желаниями без адреса — одно предупреждение» | Б-1 | дедупликация `unreachable` | DCS «нет адреса — недостижимый userId (без повторов), остальные приглашены» (M5, M9); предупреждение само — оставленный ER-тест «у адресата нет telegramId…» |
| `er/invite-wishers.er.test.ts`: «отказ пользователей → ошибка, ничего не опубликовано» | Б-6 | `Err` чужого UC (второй раунд) | один `Err` чужого UC на ER — оставлен «отказ курсов → ошибка, … лог и запись в oplog» |
| `er/invite-wishers.er.test.ts`: «реагирует на stream.stream.created из шины» | Б-7 | `subscribe` | smoke (S1) |
| `er/confirm-wish.er.test.ts`: «реагирует на questionnaire.completed из шины» | Б-7 | `subscribe` | smoke `wish.module.test.ts` — именно это событие (S1) |
| `er/abandon-wish.er.test.ts`: «реагирует на questionnaire.abandoned из шины» | Б-7 | `subscribe` | доставку держит smoke на `confirmWish` (S1); `on` — Def и снимок |
| `er/wish-from-next-choice.er.test.ts`: ««повторить» стартовый модуль курса (isFirst)…» | Б-6 | то же, что «повторить»; отличие — флаг `isFirst`, который ни DCS, ни ER не читают | DCS ««повторить» последний или единственный модуль курса…»; `isFirst` в коде не используется |
| `er/wish-from-next-choice.er.test.ts`: ««повторить» модуль вне опубликованных курсов — желаний нет, записи нет» | Б-1 | ветка DCS: места нет | DCS ««повторить» модуль вне опубликованных курсов (места нет)…» (M7) |
| `er/wish-from-next-choice.er.test.ts`: ««дальше» после последнего модуля — желаний нет, записи нет» | Б-1 | ветка DCS: нет следующего | DCS ««дальше» после последнего модуля или вне курсов — желания нет» (M8) |
| `er/wish-from-next-choice.er.test.ts`: `it.each` «курс не ответил при выборе %s…», строка `wants_repeat` | Б-6 | `Err` чужого UC | `needsPlace` (выбор не `undecided`) — DCS; оставлена строка `wants_next` (один `Err` чужого UC на ER) |
| `er/confirm-wish.er.test.ts`, `er/abandon-wish.er.test.ts`: вторая половина «желание не pending — игнор» (`confirmed`/`abandoned` на другой курс) | Б-6/Б-21 | игнор желания в другом статусе | в тесте оставлен первый статус (`expressed`); перечень — `from` `confirm`/`abandon` в Def |
| `uc/cancel-wish.uc.test.ts`: `it.each` «отменяет %s-желание на курс», строка `confirmed` | Б-21 | отмена из второго статуса `from` | `wish.ar.test.ts`: «expressed → cancelled»; `wish.rules.test.ts`: «expressed — ok»; перечень — `from` `cancel` в Def и снимке (мутация X — 0 fail в обеих сторонах, это объявление) |
| `uc/cancel-wish.uc.test.ts`: «отменяет желание на модуль по варианту { kind: module }» | Б-6 | то же, что «отменяет желание на курс» | UC не ветвится по виду цели; поиск `findAllByUserAndTarget` в тесте подменён и цель не читает; вариант цели — Def; выбор по виду цели — `wish-selection.dqs.test.ts`, `wish.json-repo.test.ts` («findAllByUserAndTarget: module») |
| `uc/create-course-wish.uc.test.ts`: `it.each` «WISH_ALREADY_EXISTS …», строки `expressed`, `confirmed` | Б-1/Б-6 | статус в payload и активность статуса | `wish.rules.test.ts`: «есть активное — WISH_ALREADY_EXISTS со статусом существующего» (R); активность `confirmed` — UC create-module (Q1), DQS «активное предпочитается…» |
| `uc/create-module-wish.uc.test.ts`: `it.each` «WISH_ALREADY_EXISTS …», строки `expressed`, `pending` | Б-1/Б-6 | то же | то же (R); активность `expressed`/`pending` — Q2, `wish.ar.ts` `ACTIVE_STATUSES` |
| `uc/list-user-wishes.uc.test.ts`: «query ничего не пишет: файл не изменился» | Б-9/не может упасть | отсутствие записи | у query нет `uow` (`execute` принимает `UnitOfWork` и не использует); отдельный `it` на «записей нет» — Б-9 |
| `wish.module.test.ts`: прежний smoke на `WishRepoFake` | Б-5/Б-10 | то же, на фейке | заменён smoke на настоящем репозитории (раздел «Новые») |
| `platform/domain/src/wish/wish/wish.ar.test.ts`: «новое желание в статусе из входа, без событий» (`WishAr.create`) | Б-13 | мёртвый экспорт | см. «Б-13» ниже; `createForCourse`/`createForModule` держат статус и состояние создания |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `er/fulfill-wish.er.test.ts`: «confirmed → fulfilled на момент часов приложения» | `it.each` 2 статуса → один `it`, статус `confirmed` | Б-21 |
| `er/invite-wishers.er.test.ts`: «цель не совпала — желание не зовётся, поток и адреса не спрашиваются» | `it.each` 2 → один (`курс не начинается с модуля`) | ER-проводка: нет совпавших — вопроса потоку и адресам нет (`question.stream`/`addresses` не заданы) |
| `er/confirm-wish.er.test.ts`, `er/abandon-wish.er.test.ts`: «желание не pending — игнор…» | два вызова (два статуса) → один (`expressed`) | Б-6; убраны константа `OTHER_COURSE` и второй сид |
| `er/wish-from-next-choice.er.test.ts`: «курс не ответил — ошибка реакции, ничего не записано» | `it.each` по двум выборам → один (`wants_next`) | Б-6; `isFirst: true` остался в ответе стаба (обязательное поле контракта) |
| `uc/cancel-wish.uc.test.ts`: «отменяет желание на курс» | `it.each` 2 статуса → один (`expressed`) | Б-21 |
| `uc/cancel-wish.uc.test.ts`: «желания нет — WISH_NOT_FOUND с целью, ничего не записано» | убрана `expect(error.kind)`; добавлено `wishes.saved == []` | урок 7: `kind` — Def; проверка «ничего не записано» — по правилу «своя ошибка `load`» |
| `uc/create-course-wish.uc.test.ts`, `create-module-wish.uc.test.ts`: «WISH_ALREADY_EXISTS при активном желании — со статусом существующего» | `it.each` 3 → один; статус не по умолчанию (`pending` у курса, `confirmed` у модуля); убрана `kind` | Б-6, урок 4 (значение переносится в payload — R), урок 7 |
| `uc/create-course-wish.uc.test.ts` «enrollable: false…», `create-module-wish.uc.test.ts` «модуль недоступен…» | убрана `expect(error.kind)` | урок 7 |
| `wish.module.test.ts` | см. «Новые» | строка «Модуль» |
| `infra/wish.json-repo.test.ts`: `sample` | `WishAr.create({…, status: 'expressed'})` → `WishAr.createForModule({ uuid, userId, moduleId })` | Б-13; набор `RepoContract` зелёный (26 `it` Ф3 не тронуты) |

## Новые
| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `wish.module.test.ts`: «dispatch: createCourseWish пишет желание на диск» | Модуль | S2; правка сборки/репозитория (`WishJsonRepo`, файл `wishes.json`) |
| `wish.module.test.ts`: «subscribe: questionnaire.completed на шине — желание на диске подтверждено» | Модуль | S1; доставка шиной `confirmWish`, чтение/запись json |

Сборка: `WishJsonRepo` на файле во временном каталоге (`useTempDir`), `AwaitingBus` + `module.subscribe()`, фасады курсов и анкет — `StubFacade` по Def (ARC-06). Желание после подписки читается с диска новым экземпляром репозитория. Job у модуля нет (`jobs` пусты) — `runJob` не проверяется.

## Новые якоря (тесты, названные в «где покрыто»)
| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `platform/domain/src/wish/wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал, и возвращает их»; `wish/wish.ar.test.ts`: «вид цели важен: id курса среди модулей не реализует желание на курс» | ER fulfill «курс не включает модуль», «другой модуль» (M1, M2) |
| `wish-invitation.dcs.test.ts`: «приглашает совпавших…», «ничего не совпало — вопросов нет», «есть совпавшие — вопрос о потоке и адресах… без повторов», «потока нет — никого не зовём…», «нет адреса — недостижимый userId (без повторов)…» | ER invite: форк, «другой модуль», «несколько совпавших», «поток не найден», «несколько желаний без адреса» (M3–M6, M9) |
| `wish-next-choice.dcs.test.ts`: ««повторить» модуль вне опубликованных курсов (места нет)…», ««дальше» после последнего модуля или вне курсов…», ««повторить» последний или единственный модуль курса…» | ER next-choice (M7, M8) |
| `wish.rules.test.ts`: «есть активное — WISH_ALREADY_EXISTS со статусом существующего» | UC create-course/create-module, строки статусов (R) |
| `wish.module.test.ts`: оба `it` | удалённые `subscribe` четырёх ER (S1) |

## Б-13: `WishAr.create`
`grep -rn "WishAr\.create\b\|\.create(" ` по репо без `node_modules` и `.git`: `WishAr.create(` — только `platform/domain/src/wish/wish/wish.ar.test.ts:21` и `backend/wish/src/infra/wish.json-repo.test.ts:49` (остальные `.create(` — `BotWorld.create`, `UiChatWorld.create` в `runners/` — другие классы; в `conductor/` — упоминания в отчётах). Вызовов в прод-коде нет. Сделано: `sample` → `createForModule`; из `wish.ar.ts` удалён метод `create`; из типа `CreateWish` удалено поле `status` (его читал только `create`), тип оставлен — через него `UniqueWishCtx` и `isFor` берут тип цели (`CreateWish['target']`, DOM-01 не пускает `wish.state` в правила); удалён тест «новое желание в статусе из входа, без событий». `docs gen --check` — расхождений нет.

## Дыры, дубли вне границ, сомнения
- **Дыра:** `cancel-wish.uc.ts` принимает `expectedVersion` (`this.expectVersion`), но «версия расходится» не проверяется ни в UC, ни в домене. Правило брифа: один `it` на такой UC. Новый тест не писал (бриф).
- **Дыра (малая):** граница «одновременно» у `isCreatedAfter` — сомнение 6 Ф4, не менялось.
- **Дубль вне границ:** `runners/u7-bot/tests/wish/wish-legacy-records.integration.test.ts` — фолбэк `updatedAt`/`version` (Б-9), отмечен в Ф4; не трогал.
- **Оставлено с обоснованием (ER):** «среди завершённых желаний на ту же цель выбирает активное pending» в `confirm`/`abandon` — проводка `WishSelectionDqs` в ER: мутация «взять первое» (C2) роняет только его (DQS-тесты домена об этом не знают); «чужой ownerInfo — ничего не загружено» — раннее завершение ER (`loads === 0`), логика разбора — в домене (`wish-questionnaire-owner.test.ts`); «желаний нет» у `fulfill`/`invite` — «нет кандидатов — нет вызовов» (`testing.md` § 1) — то же `length > 0`, что у DCS (урок 6 Ф4: это Б-12 для `question()`, но не для ER, который тут решает «звать фасад или нет»); «отказ вызова … лог и запись в oplog», «отказ курсов …» — `Err` чужого UC, по одному на ER (у `fulfill` — `Err` из `GetSameModules`, у `invite` — тоже; у `confirm`/`abandon` вызовов нет).
- **Оставлено в UC:** «чужое желание — ACCESS_DENIED» у `cancel-wish` — единственный denied (проводка Policy); матрицу ролей держит `wish.policy.test.ts`. «Порядок правил: курс/модуль раньше дубля» (create-course/create-module) — порядок объявлен в Def как «сохраняемое поведение legacy» (комментарий Def); при сомнении — поменять правила местами и сослаться, тест — единственный страж.
- **UNAUTHORIZED / SERVER_INTERNAL из разметки flash:** тестов «guest — UNAUTHORIZED» и «исключение → SERVER_INTERNAL» в файлах на момент шага уже не было (разметка устарела по строкам); оставлены только отказы стаба (`CoreErrors.SERVER_INTERNAL.err()` как ответ фасада — `Err` чужого UC, не исключение).
- **Сомнение:** `WishRepoFake` в `backend/wish/src/wish/wish.repo.fake.ts` по-прежнему нужен UC/ER (фейк порта) и Ф3-тесту `wish.json-repo.test.ts` (`fake`) — не трогал.
- Эскалаций нет.
