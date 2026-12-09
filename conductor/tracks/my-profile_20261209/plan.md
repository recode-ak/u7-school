# План: «Мой профиль» — имя, настройки, отзывы, достижения

**Трек:** `my-profile_20261209` · [spec](./spec.md) · постановка — [setup/](./setup/)
**Где:**
- worktree `~/dev/kalki/u7-school-my-profile`, ветка `my-profile`; слияние в `main` — Нурболат. Основную копию `~/dev/kalki/u7-school` не трогать: там трек `test-audit-u7`.
- Правила соседства — `plan.md` трека `test-audit-u7` § «Параллельный трек»: пакеты `dmg-core` и `dmg-ui` не правятся (всё нужное есть в `dmg-ui` 0.25.0 — проверено черновиком плана); общие файлы conductor (`tracks.md`, `queue.md`, `roadmap/debt/`) — точечно; сгенерированное (`docs/state/`) при конфликте — перегенерировать.
- Ф3, Ф9 и Ф11 касаются отзывов и `frontend/`, которые аудит переписывает (его ФР-2 — `school-reviews.view.ts` ↔ `review-texts.ts`): перед ними — `git log main` и `herald inbox` на notify соседа; общее брать после его слияния, не копировать.
- Push, слияние, действия с `data/` — с подтверждения Нурболата без таймаута. Миграция в треке — только скрипт и тесты на фикстурах.

**Общее для фаз:**
- TDD: red (`dmg-test-designer`) → green (автор) → ревью; тесты затронутого модуля пересматриваются целиком (TST-08), удаление — строкой «что защищал → где покрыто» в `summary.md`.
- Тесты, закрепляющие состав (списки UC модулей, модулей приложения, UI-модулей, операций `oplog`, граф), правятся в той фазе, где меняется состав.
- После слияния `main` с итогом Ф1 трека `test-audit-u7` новые тесты пишутся по его `test-strategy.md`.
- Тексты — `docs/ux.md` § 9 «факты и открыто», регистр «ты».

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| 1 Домен `user` | Стандарт — новое доменное поведение, граница доверия | `dmg-tech-lead` Sonnet, high | `dmg-test-designer` Sonnet, high | `dmg-domain-author` Opus; `dmg-api-author` Sonnet | `dmg-reviewer` Opus, high |
| 2 `stream`: сводки, `days` | Стандарт — новые расчёты по зоне и неделям | Sonnet, high | Sonnet, high | `dmg-domain-author` Opus; API Sonnet | Opus, high; `dmg-security-auditor` Opus, high |
| 3 `peer-review`: отзывы о человеке | По образцу — `listMyReviews` | Sonnet | Sonnet | Sonnet | Opus, high; `dmg-security-auditor` Opus |
| 4 Модуль `messages` | Стандарт — новый модуль, правило, `F.sensitive` | Sonnet, high | Sonnet, high | `dmg-domain-author` Opus; API Sonnet | Opus, high; `dmg-security-auditor` Opus, high |
| 5 Раннер: регистрация, ник, пояс, личный канал | Стандарт — граница доверия, сквозные тесты | Sonnet, high | Sonnet, high | `dmg-api-author` Sonnet | Opus, high |
| 6 D-DEBT-13 | По образцу — поле в готовом экране | — (бриф — текст вызова) | Sonnet | flash | Sonnet |
| 7 Миграция имён (скрипт) | Стандарт — данные | Sonnet, high | Sonnet, high | Sonnet | `dmg-data-keeper` Sonnet; Opus, high |
| 8 UI `profile`: карточка, имя, настройки, меню | Стандарт — первый экран нового модуля, образец для Ф9–Ф11 | Sonnet, high | Sonnet, high | `dmg-ui-author` Opus | Opus, high |
| 9 Окна достижений, «Отзывы» | По образцу Ф8 | Sonnet | Sonnet | `dmg-ui-author` Sonnet | Opus, high |
| 10 Сообщения UI | По образцу Ф8 — форма и уведомление | Sonnet | Sonnet | `dmg-ui-author` Sonnet | Opus, high |
| 11 Входы из модулей, общий фрагмент связи | По образцу Ф8 — механика данных, действий, видов | Sonnet | Sonnet | flash; пересмотр тестов — Sonnet | Opus |
| 12 Финал | Стандарт — аудит, e2e, документы | orchestrator | e2e — Sonnet | `documentarian` Sonnet | `dmg-security-auditor` Opus, xhigh; сверка критериев — `dmg-reviewer` Opus, high |
| 13 По слову Нурболата: недоставка | Стандарт — API пакета | Sonnet, high | Sonnet, high | автор пакета Opus | Opus, high |

Порядок: Ф1 → (Ф2, Ф3) → Ф4 → Ф5 → Ф6 → Ф7 → Ф8 → Ф9 → Ф10 → Ф11 → Ф12 [→ Ф13]. Ф2 и Ф3 не зависят от Ф1 и друг от друга; Ф4 — после Ф1 (`directChannel`); Ф5 — после Ф1 и Ф4; Ф6 — после Ф2 (`days`); Ф8 — после Ф1 и Ф5; Ф9 — после Ф2, Ф3, Ф8; Ф10 — после Ф4 и Ф8; Ф11 — после Ф8 и Ф10 (кирпич связи).

## Фаза 1: домен `user` — правило имени, временное имя, правка, часовой пояс, ник [checkpoint: e629661]

- [x] Task: Подготовка трека — базовая линия: `bun run check`, `CI=true bun test` (тесты, файлы, секунды) — в `summary.md`; раздел «Пилот ролей» в `summary.md` (постановка: `dmg-user` ×2, `dmg-ux`, `dmg-product`, `dmg-tech-lead` — что дали, что правил orchestrator) `1d05eba`
- [x] Task: Бриф `slices/user-name.md` — `dmg-tech-lead`: правило имени (`platform/domain/src/user/user/user-name.ts`, экспорт через `contract.ts`; по решению 13 spec — схема valibot `UserName`, не класс), константа «Без имени» в домене, `nameSource?: 'default' | 'given'` в state и `UserView`, UC `renameUser`, `setTimeZone`, `syncNick` (по субъекту), `registerGuest` с сырым `first_name` и источником (личка → `directChannel: 'open'`, группа → `'never'`), признак личного канала `directChannel?: 'open' | 'blocked' | 'never'` в state и `UserView` и UC его смены (только при смене, вызывает раннер), ошибка `USER_NAME_INVALID` с причиной (`too_short`, `too_long`) `1a77638`
- [x] Task: Red — `dmg-test-designer` `7ddd534`
    - [x] VO: чистка `\p{Cc}`, `\p{Cf}`, U+3164, U+115F, U+1160, U+FFA0; «.», пустое, однобуквенное — непригодно; «Ли», «Марина» — пригодно; > 60 — `too_long`
    - [x] `registerGuest` с непригодным и пригодным `first_name`; `renameUser` (`given`, ошибка у непригодного); `setTimeZone` (задать, сбросить); `syncNick` (запись только при расхождении, снятие ника)
    - [x] смена `directChannel`: запись только при смене; регистрация (только из лички) ставит `open`
    - [x] запись без `nameSource` и `directChannel` читается (старые записи)
- [x] Task: Green — `dmg-domain-author` (агрегат, VO, UC, ошибки, Policy в `platform/domain/src/user`), `dmg-api-author` (`backend/user/src`); состав модуля — `user.module.test.ts`; `bun run check` `7ddd534`
- [x] Task: Ревью — `dmg-reviewer`: тесты `user` целиком (TST-08) `7ddd534`, дубли сообщества — `9f4b9dd`
- [x] Task: Conductor - User Manual Verification 'Домен user' (Protocol in workflow.md) `e629661`

**Приёмка Ф1:**
- критерии spec 1, 2 (домен), 3 (UC) закрыты тестами VO и UC;
- второй копии правила имени нет — критерий 8 брифа [user-name.md](./slices/user-name.md) (grep по всем заполнителям и `\p{…}`, включая `scripts/`, — только VO и его тест);
- запись без `nameSource` читается; `bun run check` зелёный.

## Фаза 2: `stream` — сводки учёбы и менторства, дни в обучении [checkpoint: 3ea5561]

- [x] Task: Бриф `slices/user-study.md` — `dmg-tech-lead`: `getUserStudy { userId }` + `UserStudyDqs` (по потокам: поток, период, исход как есть, шаги k из n, время на шагах; итоги: данные с, последнее занятие, дней, недель, самая долгая серия; ритм — от 4 недель истории; зона школы, неделя с понедельника; `declined` не отдаётся), `getUserMentoring { userId }` (потоки ментора по статусу, период, студентов всего, исходы по категориям), поле `days` в `getStudentProgress`; `allowAll`, `callers: ['user']`; замер времени на фикстуре `894f93c`
- [x] Task: Red — `dmg-test-designer`: исходы как есть (включая ушёл сам / снят ментором / снят за бездействие), шаги, время, дни, недели, серия, ритм при короткой истории, нет данных — нет строки; менторство; `days` `7a5ca65`
- [x] Task: Green — `dmg-domain-author` (Def, DQS в `platform/domain/src/stream`), `dmg-api-author` (`backend/stream/src`); состав модуля; `bun run check` `7a5ca65`, `findByStreams` по замеру — `23f006a`
- [x] Task: Аудит — `dmg-security-auditor`: новые чтения чужих данных по `userId` — что не отдаётся лишнего (таблица «Что не отдаётся» брифа: `declineReason`, `nextPreference`, `alumniReview`, `abandonDetails.who`, `F.service`, `F.sensitive`; ответов анкет в `stream` нет) `184924f`
- [x] Task: Ревью — `dmg-reviewer` `184924f`, тест состава `user` — `a346418`
- [x] Task: Conductor - User Manual Verification 'stream: сводки' (Protocol in workflow.md) `3ea5561`

**Приёмка Ф2:** критерий 6 на уровне домена; исход — категориями `student.status` и `abandonDetails` как есть, без слов-оценок; аудит без открытых `error`; время `getUserStudy` на фикстуре — в `summary.md`; `bun run check` зелёный.

## Фаза 3: `peer-review` — отзывы о человеке [checkpoint: 25fc524]

- [x] Task: Проверить соседа: `git log main -- frontend/peer-review frontend/school`, `herald inbox` — слит ли вынос общего `review-texts.ts` (ФР-2 `test-audit-u7`); слит — `git merge main` до работы — main не сдвинулся с базы `47d0354`, вынос не слит, merge не нужен
- [x] Task: Бриф `slices/reviews-about.md` — `dmg-tech-lead`: `getUserReviewStats { userId }` (получено, потоков), `listReviewsAbout { userId }` (`allowAll`, по всем потокам, новые сверху), `listMyReviews` — `visible: true` вместе с экраном в Ф9 `886d1d1`
- [x] Task: Red — `dmg-test-designer`: счётчик, список о человеке, пусто, отзыв о другом не попадает `7571b25` (пусто — тавтология `map`/`Set`, снято ревью; «о другом» — владелец `review.json-repo.test.ts`)
- [x] Task: Green — `dmg-domain-author` (`ReviewsAboutDqs`, два Def, тест состава домена удалить — Q-6), `dmg-api-author` (два UC через готовый `findByRecipient`, `listMyReviews` — через DQS, вертикаль `backend` — два dispatch); `bun run check` `7571b25`
- [x] Task: Аудит — `dmg-security-auditor` (тексты всем — решение 6 spec; что отдаётся об авторе) и ревью — `dmg-reviewer` `4ea31b5`, тест свойств Def `getReviewOccasions` — `f0afef0`
- [x] Task: Conductor - User Manual Verification 'peer-review: отзывы о человеке' (Protocol in workflow.md)

**Приёмка Ф3:** критерий 7 на уровне UC; тест состава домена `peer-review.module.test.ts` удалён, вертикаль `backend` дополнена; репозиторий не менялся; `bun run check` зелёный.

## Фаза 4: модуль `messages` — сообщения через бота (домен и API) [checkpoint: c30686b]

- [x] Task: Бриф `slices/messages.md` — `dmg-tech-lead` (скил `dmg-architecture`, `dmg-core gen`): модуль `messages` (`dependsOn: user`), агрегат `message` (от, кому, текст `F.sensitive`, когда, `replyTo?`), UC `sendMessage { toUserId, text, replyTo? }` по субъекту, правило достижимости адресата (`directChannel: blocked` → `RECIPIENT_UNREACHABLE`; нет поля — достижим), себе нельзя, лимит длины текста; событие отправки; чтение для уведомления (`getMessage`, только отправитель и адресат); модуль в `AppDef` `8b05f3c` (Q-1 срок хранения текста — по таймауту А: без срока, долг в Ф12; `open-school.app.test.ts` — удалить, Q-6)
- [x] Task: Red — `dmg-test-designer`: отправка, ответ, недостижимый адресат (`blocked`), неизвестный признак — отправка проходит, себе — отказ, длина; чтение сообщения чужим — отказ `1222ad0` (29 тестов; длина — у схемы, не у UC)
- [x] Task: Green — `dmg-domain-author` (Opus), `dmg-api-author` (json-репозиторий, сборка в `runners/assembly`); состав приложения (`open-school.app.test.ts`, граф); `bun run check` `1222ad0` (`open-school.app.test.ts` удалён; `package.json` пакета — `dmg-core` из git вместо npm от `gen`)
- [x] Task: Аудит — `dmg-security-auditor`: текст `F.sensitive` не уходит во внешний контур, чтение — только участники, подмена отправителя невозможна `0dc6520` (`error`/`warn` нет; info: не `personal` по `delegation.md` §4, `MdText` — вход Ф10)
- [x] Task: Данные — `dmg-data-keeper`: новый каталог `data/messages/`, бэкап его захватывает `0dc6520` (блокеров нет; бэкап захватывает без правки; offsite и рост файла — в долг Q-1)
- [x] Task: Ревью — `dmg-reviewer` `0dc6520` (`error`/`warn` нет; info приняты, кроме smoke на фейке и `if (!created.ok)`)
- [x] Task: Conductor - User Manual Verification 'Модуль messages' (Protocol in workflow.md)

**Приёмка Ф4:** критерий 5б на уровне домена; новый модуль в графе, `dependsOn` без цикла; аудит без открытых `error`; `bun run check` зелёный.

## Фаза 5: раннер — регистрация, ник, часовой пояс, личный канал [checkpoint: 83a1b10]

- [x] Task: Бриф `slices/runner-identity.md` — `dmg-tech-lead`: регистрация только при личном обращении (решение 13 spec): из групп не регистрировать, манифест сообщества `OPEN_SCHOOL_COMMUNITY` снять (в группе сообщества бот ничего не делает), заявка в группу студентов — отказ, если человек не зарегистрирован или `directChannel: blocked`; `telegram-guests.ts` передаёт сырой `first_name`, константа `TELEGRAM_GUEST_DEFAULT_NAME` уходит; сверка ника в `ensure()` по уже прочитанному `UserCaller`, `syncNick` от имени человека только при расхождении; `places.place(uuid)` в `open-school-bot.ts` — зона человека через `callers.resolve`, иначе зона школы; признак личного канала: `my_chat_member` в личке `kicked` → `blocked`, `member` → `open`, любое личное обращение → `open` — по уже прочитанному пользователю, запись только при смене `d9baa87`
- [x] Task: Red — `dmg-test-designer` по таблицам «Сценарии тестов и владельцы» и «Судьба существующих тестов» брифа (с ними — новые `StudentGroupJoinGate`, `SchoolPersonPlaces`, e2e `streams-group`, `community-groups`, `dev-persona`, тесты сообщества): из групп регистрации нет, сигналы сообщества не вызывают UC, заявка в группу студентов незарегистрированного или заблокировавшего бота — отказ, зарегистрированного — как раньше; имя «друг» → «Без имени» и `nameSource: 'default'` в тестах `telegram-guests*`; ник: ноль записей без смены, запись при смене, снятие; часовой пояс человека и школы; блокировка и разблокировка бота, личное сообщение после блокировки, ноль записей без смены `f89e36b`
- [x] Task: Green — `dmg-api-author`; `u7-app.oplog.test.ts` (операции, имя гостя); сторож группы студентов (удаление без аккаунта, отказ в заявке, сообщения), снятие сообщества школы целиком (манифесты, исполнитель, ключ `school`), очередь личного `my_chat_member`, `substitute` dev без `username`; долг D-DEBT-20…22; документы раздела «Документы» брифа; `bun run check` `f89e36b`
- [x] Task: Ревью — `dmg-reviewer`: тесты `telegram-guests*` целиком `1c723e7`
- [x] Task: Conductor - User Manual Verification 'Раннер' (Protocol in workflow.md) `83a1b10`

**Приёмка Ф5:** критерии 3, 4 и 5б (признак личного канала) в раннере; решение 13 spec (регистрация только из лички, сообщество без сигналов, отказ в заявке); `grep -rn TELEGRAM_GUEST_DEFAULT_NAME runners` пусто; `bun run check` зелёный.

## Фаза 6: D-DEBT-13 — дни в обучении на экране прогресса [checkpoint: 40a54ac]

- [x] Task: Red — `dmg-test-designer`: строка дней в обучении на экране прогресса (код и вид) `3e1424b` (6 сценариев: вид — дата и дни, без дней, без даты; код — перенос, нет у домена; мир `withDays`)
- [x] Task: Green — flash: `days` в `platform/ui/src/learning/shared/study-progress.screen.ts`, `frontend/learning/logic/src/shared/study-progress.scode.ts`, вид `chat`; `bun run check` `3e1424b` (flash $0.036, 1 эскалация — тест зоны зависел от дней, поправил тестировщик; снимки превью, `docs/state`)
- [x] Task: Долг — снять D-DEBT-13 в `roadmap/debt/product.md`, ссылки; ревью — Sonnet `6f6f241` (warn — JSDoc зоны, info — 3 дубля тестов удалены; ссылки в `roadmap/` по месту)
- [x] Task: Conductor - User Manual Verification 'D-DEBT-13' (Protocol in workflow.md) `40a54ac`

**Приёмка Ф6:** критерий 9; записи D-DEBT-13 нет; `bun run check` зелёный.

## Фаза 7: миграция имён — скрипт и сухой прогон на фикстурах [checkpoint: 5849b63]

- [x] Task: Бриф `slices/migrate-names.md` — `dmg-tech-lead` `91b65ad` (Sonnet 110k; + метод Ar `resetName`, классы записей, CLI отдельно от ядра): `scripts/migrate-user-names.ts` по образцу скриптов `docs/ops/data.md`; запись через json-репозиторий и метод агрегата (одноразово, без постоянного админ-UC); `--dry-run` — отчёт «было → станет», без записи; правило — VO Ф1; «друг» точно → «Без имени» + `default`; идемпотентность
- [x] Task: Red — `dmg-test-designer` `750e5aa` (3 теста Ar, ~14 ядра, 5 CLI; эскалация ARC-04 — тесты на `UserView` из contract): во временном каталоге — сухой прогон не меняет ни байта, отчёт, применение, повтор без изменений, пригодные нетронуты
- [x] Task: Green — Sonnet `750e5aa` (`dmg-api-author`); запись в `docs/ops/data.md` (как запускать при выкатке); `bun run check`
- [x] Task: Проверка — `dmg-data-keeper` `c6a6e25` (Sonnet; E1/E2/W1–W4 — порядок выкатки переписан): протокол опасной задачи, `bun run backup`, откат; `data/` в треке не тронут
- [x] Task: Ревью — `dmg-reviewer` `c6a6e25` (Opus high; 2 warn, 5 info — исправлены)
- [x] Task: Conductor - User Manual Verification 'Миграция имён' (Protocol in workflow.md) `5849b63`

**Приёмка Ф7:** критерий 8 (тест сравнивает каталог до и после сухого прогона); порядок выкатки в `docs/ops/data.md`; `git status data/` чист; `bun run check` зелёный.

## Фаза 8: UI-модуль `profile` — карточка, имя, настройки, меню [checkpoint: 139d695]

- [x] Task: Бриф `slices/profile-card.md` — `dmg-tech-lead` (скил `dmg-ui`) `ca4ff89` (Sonnet high, 333k; открытых вопросов нет; `visible: true` у пяти UC, e2e «свой профиль и имя» перенесён из Ф12 — Р-15; прод `students.json` — 104 записи, ниже триггера): UI-модуль `profile` (`platform/ui/src/profile`, `frontend/profile/{logic,chat}` через `bun run gen`); экран `profile` с необязательным `userId` (нет — свой); форма имени (непригодное — замечание схемы входа у поля `name`); экран `settings` и выбор пояса (состав списка — в брифе); класс показа имени с пометкой в `frontend/app`; кирпич связи (ник-ссылка `kit.link` + «✉️ Написать») в `frontend/profile/chat/src/public.ts`; строка достижений; «👤 Профиль» в главном меню и приветствие при временном имени (`frontend/home`); раздел «Читаемость графа»
- [x] Task: Red — `dmg-test-designer`: строки для владельца и чужого одинаковы, кнопки различаются; пометка временного имени и код без ника; форма имени — ошибка у поля, введённое цело; настройки; ник-ссылка и «Написать», без ника — строка; меню и приветствие `422406a` (≈75 прогонов; прототип тестировщика в scratchpad — три поправки фреймворка; эскалация автора — тип `ROWS`)
- [x] Task: Green — `dmg-ui-author` (Opus): Def, коды, виды `chat`, сторис, набор UI-модулей; `bun run check`, `arch:check` `422406a` (граф 656/1140 → 666/1159; 7417 pass)
- [x] Task: Ревью — `dmg-reviewer` `422406a` (Opus high: error DOM-18 — меню через `isNameDefault()`, warn JSDoc — исправлены; вопросы владельца без ника и двойного ника — на ручную проверку Ф12)
- [x] Task: Conductor - User Manual Verification 'UI profile' (Protocol in workflow.md) `139d695`

**Приёмка Ф8:** до первого экрана, зовущего `getUserStudy` (карточка), — число записей `data/streams/students.json` на проде (снимает Нурболат; аудит Ф2, C-DEBT-80): выше триггера — кэш или индекс до экрана; критерии 2 и 4 (экраны), 5 (своя карточка из меню), 5а (ссылка и «Написать»); граф читается (входы, выходы); `bun run check` зелёный.

## Фаза 9: окна достижений и «Отзывы» [checkpoint: d346173]

- [x] Task: Бриф `slices/achievements.md` — `dmg-tech-lead` `2fd9f93` (Sonnet, 238k, 15 мин; стратегических вопросов нет, Q-1 и Q-2 → А; экраны `profileStudy`, `profileMentoring`, `profileAuthoring`, `profileReviews` в `viewProfile`; ряды кнопок — в Ф9; C-DEBT-80 — правка до `visible` не нужна): набор достижений (студент — записи, ментор — `getUserMentoring`, автор — `listCourses`/`listModules` с `authorId` и `status`), открытый для нового (капитан), окна «🎓 Учёба», «🧑‍🏫 Менторство», «✍️ Авторство»; экран `reviewsAbout` (свой — `listMyReviews`, чужой — `listReviewsAbout`; `ReviewCardText` из `fe-peer-review-chat/public`)
- [x] Task: Red — `dmg-test-designer`: нет данных — нет достижения; человек со всеми тремя — три окна; окна — только факты, строка без данных скрыта; отзывы — листание, пусто свой и чужой `c07b228` (Sonnet; ~150 тестов, по ревью −42 — повторы снимков видов и лишние значения; эскалация автора — помощник `cardOf`; `StudyDuration` → `fe-app`)
- [x] Task: Green — `dmg-ui-author` Sonnet; `bun run check` `c07b228` (граф 666/1159 → 677/1181; 7526 pass; 0 кругов гейта)
- [x] Task: Ревью — `dmg-reviewer` `c07b228` (Opus high: error TST-08 — тесты видов повторяли снимки; warn `PageWindow`, `hint`, JSDoc Def, `Params` — исправлены)
- [x] Task: Conductor - User Manual Verification 'Достижения и отзывы' (Protocol in workflow.md) `d346173`

**Приёмка Ф9:** до `visible: true` у `getUserMentoring` — разобрать, почему он дороже одного разбора записей (замер Ф2: 1,4 с против 0,49 с на 5 000; вероятно, `streams.findAll` со снимками контента), см. C-DEBT-80; критерии 5а (достижения и окна), 6 и 7 на экранах; без сравнений, мест и процентов; `bun run check` зелёный.

## Фаза 10: сообщения через бота — UI [checkpoint: 77d30d6]

- [x] Task: Бриф `slices/messages-ui.md` — `dmg-tech-lead` (скил `dmg-ui`): форма «Написать через бота» (одно поле, адресат в шапке), исход — «Сообщение отправлено»; действие отключено с причиной при `blocked` (текст — по spec ФР-14: подсказка — ник, иначе группа сообщества школы со ссылкой и группа потока без ссылки), `catches: RECIPIENT_UNREACHABLE`; уведомление адресату на событие отправки с «↩️ Ответить» (форма ответа) и «👤 Профиль»; встраивание в кирпич связи и чужой профиль `7b2ee08` (Sonnet, 241k, 12 мин; UI — сторис `writeMessage` в модуле `profile`, формы «Написать»/«Ответить», уведомление с достижениями как у карточки; e2e проводки из Ф12; Q-1 → Нурболат: А, «✉️ Написать» = через бота, кнопка `t.me` уходит, ник отправителя в уведомлении — `q_js2t2iiu5k`)
- [x] Task: Red — `dmg-test-designer`: отправка и уведомление, ответ, отключено с причиной, гонка — отказ домена у формы `a431e2d` (Sonnet; по ревью удалены повторы снимков ссылок и уровня `DirectChannelGate`; e2e проводки «отправка → уведомление → профиль → ответ» — из Ф12)
- [x] Task: Green — `dmg-ui-author` Sonnet; `bun run check` `a431e2d` (граф 677/1181 → 684/1202; 7561 pass; 0 кругов гейта; эскалация — обвязка `messageOf` без `actions` → тестировщик)
- [x] Task: Ревью — `dmg-reviewer` `a431e2d` (Opus high: `error` нет; 11 warn — TST-08 (тесты повторяли снимки ссылок и уровень gate), решение «недостижим» в канале → из `availability`, строка ника в уведомлении по ответу Нурболата, `communityUrl` обязателен, JSDoc Def — исправлены; spec согласована с Q-1)
- [x] Task: Conductor - User Manual Verification 'Сообщения UI' (Protocol in workflow.md) `77d30d6`

**Приёмка Ф10:** критерий 5б на экранах; `bun run check` зелёный.

## Фаза 11: входы из других модулей, общий фрагмент связи [checkpoint: 2dae013]

- [x] Task: Проверить соседа (`git log main`, `herald inbox`), при слиянии его фаз аудита `frontend/` — `git merge main` — main не сдвинулся с базы `47d0354`, merge не нужен
- [x] Task: Бриф `slices/profile-entries.md` — `dmg-tech-lead`: `userId`/`mentorId`/`nick` в данные экранов `enrollment-request`, `group-request`, `student-history`, `stream-students`, `stream-card`; действия «👤 Профиль» (`at({userId})`); ник ментора в `stream-enroll.view.ts` и `stream-invite.view.ts` — через кирпич связи; зависимости `fe-streams-chat`, `fe-courses-chat`, `fe-mentoring-chat` на `fe-profile-chat` (Sonnet, 265k, 12 мин; стратегических вопросов нет; `ProfilePerson` → `fe-app` (UI-30), `PersonContactVo`, `fe-mentoring-chat` на `fe-profile-chat` не нужна, `ContactLinks` — на заявках, карточке, записи и приглашении; `mondayOf` и общий класс источников достижений — отложены, Р-8)
- [x] Task: Red — `dmg-test-designer`: кнопка профиля на пяти входах, ник ментора — ссылка `6aa8c37` (Sonnet; 16 новых, 14 удалённых повторов снимков; red проверен только до загрузки модуля — эскалация автора: набор тестов без `profile`, 10 примеров вне `cases`, e2e `Аскар (@askar_zh)`)
- [x] Task: Green — `dmg-ui-author` Sonnet (объём не для flash); пересмотр тестов видов и кодов — тестировщик по ревью; `bun run check` `6aa8c37` (граф 684/1202 → 689/1212 — рёбер `includes` к действиям нет; 7574 pass; `ProfilePerson` → `fe-app`, `bun.lock` +2 строки)
- [x] Task: Ревью — `dmg-reviewer` `43c5470` (Opus high: `error` нет; 5 warn — TST-08 третий срез подряд (−8 определений, 7561 pass), `profile` перестал быть разделом — в хвосты; 8 info — JSDoc, общий `PersonContactExample` — исправлены)
- [x] Task: Conductor - User Manual Verification 'Входы в профиль' (Protocol in workflow.md) `2dae013`

**Приёмка Ф11:** критерий 5 (все входы); `grep -rn 't.me/\${' frontend` пусто; `bun run check` зелёный.

## Фаза 12: финал — аудит, e2e, документы, долг, пилот ролей [checkpoint: 6ac978c]

- [x] Task: Аудит — `dmg-security-auditor` (Opus, xhigh): сводный проход по чтениям чужих данных; запись в долг «урезанный вид пользователя без `telegramId`» (триггеры — web-канал, внешний API, кнопка связи по `telegramId`); долг «чистка сообщества» (решение 13 spec: UC `joinCommunity`/`leaveCommunity`, роль `SUBSCRIBER` и она в данных `data/users/`); долг `dmg-ui` «исход доставки уведомления → проекту» (`discussion.md` пакета или долг проекта — по `process/numbering.md`), если Ф13 не делается `eee6218` долг, `dd379f2` правки (сводный аудит: `error` нет; warn — текст-ответ уходит в открытую форму → подтверждение с именем адресата и D-DEBT-27, повторы сторожа → D-DEBT-26; ссылки в имени запрещены; C-DEBT-79 расширен, C-DEBT-81…87, D-DEBT-23…27, DISC-OS-35)
- [x] Task: e2e сценариев профиля (свой профиль и имя — сделан в Ф8, `profile.e2e.test.ts`; ментор открывает заявку → профиль → отзывы; достижения; сообщение через бота и ответ — отправка и уведомление с кнопками сделаны в Ф10, остаётся ответ по кнопке; адресат заблокировал бота — кнопка отключена с причиной) — `dmg-test-designer` `42ddef1` (4 e2e: заявка → профиль → отзывы, «Менторство», ответ по кнопке, блокировка и разблокировка; + тест полноты таблиц снимков превью — 2 примера получили снимки)
- [x] Task: Документы — `documentarian`: `docs/ux.md`, `docs/product/product.md`, `platform/ui/docs`, `docs:gen`; заготовки — `roadmap/my-profile.md` (снять или оставить вторую очередь), кандидаты: «сообщение через бота», вторая очередь входов, «капитан» — в `roadmap/` `9514308` (концепция `profile.md`, D-OS-18, ux § 9, продукт, вторая очередь в `roadmap/my-profile.md`; D-DEBT-23, 24)
- [x] Task: Пилот ролей — итог `dmg-user` и `dmg-product` (польза, правки промпта) в `process/agent-roles.md` § 4.2 и «Пилот ролей» `summary.md` `a72e55f` (`dmg-user`, `dmg-product` — 1 из 2: критерии 1, 2, 3, 5, расход не записан; `dmg-security-auditor` — второй трек, годна — Нурболат, `q_08aikgriyg`)
- [x] Task: Финальный гейт — `bun run check`, `CI=true bun test` против базовой линии, триаж красного (workflow «Финальный гейт»); сверка критериев spec 1–10 — `dmg-reviewer` `3519ba3` (7603 pass, 0 fail против 7118; критерии 1–10 закреплены — ревью критериев в `slices/final.md`)
- [x] Task: Ручная проверка панелью (свой профиль, правка имени, ментор → заявка → профиль → отзывы, сообщение через бота, блокировка и разблокировка бота) `3519ba3` (вопросами herald `q_fm8rhamosm`, `q_6quszgwqgu`: имя без пометки, без подсказки на заявках, «👤 Ментор», переключение окон; живой просмотр — Нурболат перед выкаткой)
- [x] Task: Conductor - User Manual Verification 'Финал' (Protocol in workflow.md) `6ac978c`

**Приёмка Ф12:** критерий 10; долг и кандидаты записаны; итог пилота в `agent-roles.md`; `bun run check` зелёный, рост числа тестов объяснён новым поведением.

## Фаза 13 (только по слову Нурболата): ответ о недоставке после отправки — не делалась: Нурболат не просил, долг D-DEBT-24

Делается, если трек `test-audit-u7` выпустил пакеты, а Нурболат попросил; иначе — запись в долг `dmg-ui` (Ф12).

- [ ] Task: Правка `dmg-ui` по `process/platform-edit.md`: исход доставки уведомления (`Delivery`, причина `blocked`) → проекту; решение `D-UI-NN`, релиз, подъём версии
- [ ] Task: u7-school: недоставка сообщения → признак `blocked` у адресата и уведомление отправителю «Не доставлено: {Имя} остановил(а) бота» с подсказкой; red → green → ревью
- [ ] Task: Conductor - User Manual Verification 'Ответ о недоставке' (Protocol in workflow.md)

**Приёмка Ф13:** отправитель узнаёт о недоставке после отправки; признак адресата обновлён; `bun run check` зелёный.
