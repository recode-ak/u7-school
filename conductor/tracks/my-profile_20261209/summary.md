# Итог трека `my-profile_20261209` — «Мой профиль»

Трек идёт; разделы дополняются по фазам. [spec](./spec.md) · [plan](./plan.md) · постановка — [setup/](./setup/).

## Базовая линия (2026-12-09)

Ветка `my-profile` от `4c6ff28e4`, worktree `~/dev/kalki/u7-school-my-profile`.

| Команда | Результат |
|---|---|
| `bun run check` | зелёный, 69 с |
| `CI=true bun test` | 7118 pass, 0 fail, 379 снимков; 558 файлов; 57 с |

Свежий worktree: перед `check` нужны `bun run graph` (`.dmg/graph.json` не под git, на него ссылаются документы) и `bun run seed:fixtures` (`data/fixtures` не под git, без него падает `DataDirAudit` — ловушка R-20261015-0911-18).

## Пилот ролей

Строка на каждый вызов роли ([agent-roles.md](../../../process/agent-roles.md) § 5). Постановка — пилот волны 3 (§ 4.2): `dmg-user` и `dmg-product`, 1 из 2 треков; `dmg-user` и `dmg-product` до перезапуска сессии вызывались через `general-purpose` с файлом роли. Модель и расход на постановке не записаны.

| # | Роль | Задача | Модель | Повлиял на решение | Принято замечаний | Промпт правился | Оценка orchestrator |
|---|---|---|---|---|---|---|---|
| П1 | `dmg-user` (персона «студент», [us-student.md](./setup/us-student.md)) | истории студента о профиле | — | да: «брошу, если перерывы напоказ как провал» и «не понимаю, кто что видит» → ритм только от 4 недель истории, строка без данных скрыта, строка «Так твой профиль видят другие» (ФР-6, ФР-7); «имя снова собьётся на ник» → имя из Telegram не синхронизируется (решение 3) | 7 из 8 историй; US-5 (показать работодателю вне Telegram) — за рамками (публичная страница), US-8 (часовой пояс) — второстепенно, взята как настройка | нет | полезна: боли сформулированы как проверяемые запреты; сжата orchestrator |
| П2 | `dmg-user` (персона «ментор», [us-mentor.md](./setup/us-mentor.md)) | истории ментора о заявке и сводке | — | да: пометка временного имени видна другим (ФР-2), «неполные данные как уверенный вывод» → «данные с», ритм от 4 недель; «за минуту: где учился» → карточка с тремя потоками и сводка; «прошлые отзывы» → отзывы о человеке (ФР-8) | 4 из 5; US-5 (увидит ли студент мой отзыв) — за рамками | нет | полезна: добавила взгляд читателя чужого профиля, которого у студента нет |
| П3 | `dmg-ux` ([ux-profile.md](./setup/ux-profile.md)) | сценарий UI-модуля `profile` на языке манифестов | — | да: экраны `profile` (свой и чужой — один), `settings`, `reviewsAbout`, форма имени с текстом просьбы, маркер временного имени с кодом из uuid, приветствие меню, первая очередь входов, 8 вопросов к `dmg-product` | основа ФР-2, ФР-4–ФР-6, ФР-8, ФР-9 принята; переопределены Нурболатом: строка ролей → достижения-участия (решение 11), «участие закончено» без причин → исход как есть (решение 7), видимость отзывов Б2 → всем (решение 6), кнопка «📊 Сводка» → окно каждого достижения; добавлены входы из потоков (решение 9) | нет | полезна (3-й вызов роли, пилот пройден ранее) |
| П4 | `dmg-product` ([product-profile.md](./setup/product-profile.md)) | доменная модель: изменения `user`, чтения по `userId` в `stream` и `peer-review` | — | да: VO `UserName` с правилом и местом, `nameSource`, `renameUser`/`setTimeZone`/`syncNick`, `getUserStudy` в `stream`, `getUserReviewStats`/`listReviewsAbout` в `peer-review`, мягкий state и строгость на входе UC, «новых `dependsOn` нет», порт `PersonPlaces.place(uuid)`; вопросы к `dmg-architect` → долг «урезанный вид без `telegramId`» и замер времени `getUserStudy` | почти всё принято в ФР-1–ФР-5, ФР-7, ФР-8; переопределены Нурболатом: категории исхода без `abandonDetails` → исход как есть (решение 7); «событий не нужно» — верно для `user`, событие появилось с новым модулем `messages` (решение 12) | нет | полезна: модель легла в spec почти без переписывания |
| П5 | `dmg-tech-lead` ([tech-lead-plan.md](./setup/tech-lead-plan.md)) | черновик плана: срезы → фазы, расхождения spec с кодом | — | да: авторство — готовые `listCourses`/`listModules` (нового UC в `course` нет), менторство — новый `getUserMentoring`, `PersonPlaces.place` игнорирует аргументы, нет `userId` в данных «Студентов» потока и заявок, «Без имени» уже есть в примерах `platform/ui` (grep по константе), `dmg-ui` 0.25.0 хватает без правки пакетов, список тестов состава | расхождения внесены в spec и план (`a667a9f09`) | нет | полезна |
| Ф1 | `dmg-tech-lead` | бриф `slices/user-name.md` | Sonnet, high | да: 8 расхождений spec/плана с кодом (код `USER_NAME_INVALID`, имя `UserNameVo`, `timeZone` уже в state, grep приёмки неполон, «fxgpp» правилом пропускается), 18 тактических решений (Policy `allowAll` по субъекту, `origin` при регистрации, `nameSource` не пишется для имени из Telegram, мост раннера до Ф5) | всё принято; 2 открытых вопроса решены orchestrator (тактика) | нет | полезна; 212k токенов, 66 вызовов, 8,5 мин; утверждения о коде проверены выборочно — верны |
| Ф1 | `dmg-test-designer` | red `user-name` (дважды: до и после решения 13) + чистка по ревью | Sonnet, high | да: контракт сигнатур Ar, помощник `selfCaller`/`seedSelf`; после решения 13 переписал тесты за 2 мин | всё принято | нет | полезна; ~190k токенов на три вызова; лишние уровни проверки — из брифа, не роли |
| Ф1 | `dmg-domain-author` | green домена `user` | Opus | — (исполнение) | остановлен orchestrator на середине (решение 13), продолжен с контекстом | нет | 142k токенов; нашёл ловушку: инструменты раскрывают `\uXXXX` в реальные символы |
| Ф1 | `dmg-api-author` | green прикладного слоя `user` | Sonnet | да: отступление от API-01 (`version !== storedVersion`) вместо холостой записи — по делу, бриф противоречил сам себе | принято | нет | 62k токенов |
| Ф1 | `dmg-data-keeper` | формат state `user` (подсказка гейта) | Sonnet | нет: миграция не нужна; R1 — бэкап перед выкаткой | принято | нет | 34k токенов, дёшево |
| Ф1 | `dmg-reviewer` | ревью среза `user-name` | Opus, high | да: 11 warn по тестам (два уровня, приём/отказ picklist — требование брифа против `testing.md` §3), разбор отступления от API-01 через DISC-24 пакета, MAN-11 на будущее для Ф5 | `error` нет; warn приняты все, info — большей частью | нет | полезна; 147k токенов |
| Ф2 | `dmg-tech-lead` | бриф `slices/user-study.md` | Sonnet, high | да: 10 расхождений (слов «рекомендован» в коде нет — исходов три; `cause` нужен для трёх видов ухода; зона — `StreamDeps.schoolZone`, не порт раннера; недель в домене нет — `SchoolDay` + `StudyCalendar`; анкет в `stream` нет), 15 решений (заявки не участие, «занятие» без выдачи шага, период — объединение отрезков записей, `days` до конца участия) | всё принято; Q-1 — Нурболату, Q-2…Q-8 — по рекомендации | нет | полезна; 278k токенов, 80 вызовов, 13,5 мин; утверждения о коде проверены выборочно — верны |
| Ф2 | `dmg-test-designer` | red `user-study` + 4 теста по решениям вопросов | Sonnet, high | да: проверил арифметику тестов на прототипе в scratchpad (554 pass), 5 вопросов о неоднозначностях брифа (порядок, пустой поток, поздняя заявка, строка без потока) | всё принято; вопросы решены orchestrator | нет | полезна; ~204k токенов |
| Ф2 | `dmg-domain-author` | green домена `stream` | Opus | да: `CAUSE_ORDER` отдельно от порядка picklist, корзина «ушёл без причины» первой | принято; забыл экспорт DQS в `index.ts` — доработал по эскалации API | нет | 172k токенов, 12 мин |
| Ф2 | `dmg-api-author` | green прикладного слоя + замер | Sonnet | да: замер — 75% времени чтения у valibot-разбора всего файла, `getUserMentoring` читает файл на каждый поток | принято; эскалация (экспорт в домене) — верно не правил чужой слой | нет | 104k токенов |
| Ф2 | `dmg-security-auditor` | аудит чтений по `userId` | Opus, high | да: запись студента целиком открыта через `getStudentProgress` (вопрос Нурболату → Б, данные открыты), нагрузка без ограничителя → условия приёмки Ф8/Ф9 | `error` нет; 2 warn приняты | нет | полезна; 105k токенов |
| Ф2 | `dmg-reviewer` | ревью среза | Opus, high | да: 3 error + ~15 warn по тестам (дубли уровней, судьба тестов состава), `CAUSE_ORDER` неисчерпывающий, ссылки «Р-N» брифа в коде, дубли словаря причин ухода | всё принято; правки — test-designer и domain-author | нет | полезна; 181k токенов; лишние тесты снова пришли из брифа (бриф велел и «по отдельности», и «не повторять») |
| Ф3 | `dmg-tech-lead` | бриф `slices/reviews-about.md` | Sonnet | да: `findByRecipient` уже есть — репозиторий не меняется; сборка снимка и сортировка задвоены (`ListMyReviewsUc`, `ScopeReviewsDqs`) → общий `ReviewsAboutDqs`; «потоков» = различные `scopeId`; таблица «что отдаётся» для аудита | всё принято; Q-1 (автор виден всем) решён orchestrator → А (данные открыты, `listScopeReviews` уже отдаёт то же) | нет | полезна; 68k токенов, 2 мин; строка «Пусто \| DQS» противоречила testing.md §5.1 — ушла в ревью |
| Ф3 | `dmg-test-designer` | red `reviews-about` + типы моков + чистка по ревью | Sonnet | — (исполнение) | всё принято; моки без параметров дали TS2493 в `check` — вернул orchestrator | нет | ~72k токенов на три вызова |
| Ф3 | `dmg-domain-author` | green домена `peer-review` | Sonnet | — | принято; Def руками без `dmg-core gen` при «Отклонения: нет» — поправлено во втором отчёте; `ReviewsAboutDqs` лишний в `contract.ts` — убран по ревью | нет | ~60k токенов |
| Ф3 | `dmg-api-author` | green прикладного слоя | Sonnet | нет | эскалация (tsc в чужих тестах) — верно не правил | нет | 39k токенов |
| Ф3 | `dmg-security-auditor` | аудит чтений отзывов по `userId` | Opus | нет: `error`/`warn` нет; info — обход графа людей через `authorId` (следствие открытой модели, как и `listScopeReviews`) | — | нет | 67k токенов, 1 мин |
| Ф3 | `dmg-reviewer` | ревью среза | Opus, high | да: 7 warn по тестам (дубли уровней, тавтологии пустого набора, тест свойств Def вне diff), лишний DQS в контракте | `error` нет; warn приняты все; `review.meaning.test.ts` оставлен (охраняет D-119) | нет | полезна; 122k токенов; лишние тесты снова частью из брифа |
| Ф4 | `dmg-tech-lead` | бриф `slices/messages.md` | Sonnet, high | да: сборка — два файла (`u7-app.ts`, `data-layout.ts`; `gen` подсказывает несуществующий `app.ts`), `open-school.app.test.ts` целиком — тесты состава → удалить, бэкап захватывает `data/messages/` без правки, достижимость — через готовый `getUser` + `UserAr.readonly` (контракт `user` не меняется), текст не в событии (D-63) → `getMessage` для уведомления, проверка `replyTo` | всё принято; Q-1 (срок хранения текста) — herald, по таймауту → А | нет | 217k токенов, 61 вызов, 8 мин |
| Ф4 | `dmg-test-designer` | red `messages` + правка теста json-repo + чистка по ревью | Sonnet, high | да: допущения о файлах и формах контекстов (по образцу `peer-review`) — авторы приняли без правок | всё принято; поле Ar напрямую в тесте json-repo (DOM-04) — вернул API-автор | нет | ~150k токенов на два вызова |
| Ф4 | `dmg-domain-author` | green домена `messages` | Opus | да: `gen module` отказывает при существующем каталоге (тесты Red) — тесты переносил в scratchpad на время генерации; `gen` пишет `dmg-core: ^0.18.0` из npm — `bun install` падает, исправлено на git как у соседей | принято; `view()` в Ar сверх брифа — по D-44 | нет | 113k токенов, 5 мин |
| Ф4 | `dmg-api-author` | green прикладного слоя и сборки | Sonnet | нет | эскалация (тест не компилируется) — верно не правил | нет | 89k токенов, 6 мин |
| Ф4 | `dmg-security-auditor` | аудит `messages` | Opus, high | да: таблица видов вызывающего; info — заместитель читает переписку (по `delegation.md` §4 сообщения не `personal`, оставлено), текст в уведомлении Ф10 — только через `MdText` | `error`/`warn` нет | нет | 86k токенов, 2 мин |
| Ф4 | `dmg-data-keeper` | `data/messages/` | Sonnet | нет: бэкап захватывает без правки, откат безопасен; напомнил про offsite и `F.sensitive` | принято → в долг Q-1 | нет | 34k токенов, 0,5 мин; дёшево |
| Ф4 | `dmg-reviewer` | ревью среза | Opus, high | да: 12 info (лишние проверки `kind`/payload в тестах, комментарии от шаблона, ветка `replyTo` в `execute`), причина дефекта `gen` — `package-source.ts:100` | `error`/`warn` нет; info приняты, кроме smoke на фейке (решение брифа) и `if (!created.ok)` (образец) | нет | 124k токенов, 4 мин |

**Итог постановки:** все пять отчётов изменили spec; переписывали не отчёты, а решения Нурболата поверх них (принцип «факты, оценивает человек», видимость отзывов, достижения вместо ролей). Дублей между `dmg-user` ×2 почти нет — у ментора свой взгляд. Итог пилота `dmg-user` и `dmg-product` — в Ф12 и в § 4.2 `agent-roles.md`.

## Решения Нурболата по ходу трека

- **Решение 13** (терминал, 2026-12-09, Ф1 после Red): правило имени — схема valibot без класса и без доменной ошибки; регистрация только при личном обращении к боту (без `origin` и `never`); в группе сообщества бот ничего не делает — сигналы снимаются в Ф5, чистка UC, роли `SUBSCRIBER` и данных — долг; заявка в группу студентов — отказ, если человек не зарегистрирован или заблокировал бота. Spec — решение 13, бриф `slices/user-name.md` пересмотрен.

- **Q-1 брифа `user-study`** (herald, 2026-12-09, Ф2; сначала принят А по таймауту, затем подтверждён): исход на сводке называется словами сообщения «🎓 Итог по модулю» — «пройден», «пройден, но не освоен», «не пройден»; spec, решение 7 — поправлено.

- **Видимость записи студента** (herald, 2026-12-09, аудит Ф2, `q_gthotplwz1`): запись студента публична целиком — `getStudentProgress` по-прежнему отдаёт `completionDetails.nextPreference` и `abandonDetails.who`; данные открыты по умолчанию. Таблица «Что не отдаётся» брифа `user-study` — состав сводки, не правило приватности.

- **Q-1 брифа `messages`** (herald `q_46qfx6xr8t`, 2026-12-09, Ф4; **без ответа, по таймауту → А**): срок хранения текста личных сообщений. Варианты: А — без срока, долг «политика хранения» в Ф12; Б — Job очистки в Ф4; В — не хранить после доставки. Выбран А: пересмотр дешёвый — Job очистки с порогом, без миграции схемы. Переиграть — ответом в herald до выкатки.

## Замеры

**`getUserStudy` и `getUserMentoring` (Ф2, Р-13 брифа `user-study`).** `U7App` + `apiApp.dispatch` над копией `data/fixtures` в scratchpad; прогрев 3 + 30 вызовов; балласт — записи по 40 шагов и 15 занятий (~7,4 КБ на запись, тяжелее реальных); у человека 8 записей; ментор — 10 потоков × 30. Медиана / p95 / максимум, мс.

| Балласт | `students.json` | `getUserStudy` | `getUserMentoring` | `findByUser` (parse + valibot) | `UserStudyDqs.build` |
|---|---|---|---|---|---|
| 0 | 2,2 МБ | 33 / 37 / 42 | 426 / 445 / 487 | 23 / 29 / 30 | 7 / 9 / 11 |
| 1 000 | 9,2 МБ | 101 / 107 / 130 | 1 803 / 1 970 / 1 977 | 93 / 98 / 106 | 7 / 10 / 10 |
| 5 000 | 37 МБ | 376 / 418 / 424 | 7 359 / 8 567 / 9 322 | 376 / 440 / 449 | 7 / 12 / 13 |
| 20 000 | 143 МБ | 1 367 / 2 046 / 2 416 | 29 562 / 44 951 / 45 112 | 1 488 / 1 851 / 2 152 | 8 / 46 / 63 |

Вывод: время — чтение файла (`JSON.parse` ~25%, разбор valibot всех записей ~75%); DQS и `view()` не узкое место. `getUserMentoring` читал файл на каждый поток → `findByStreams` (Р-12): 1 000 — 347 / 388 / 394, 5 000 — 1 427 / 1 685 / 1 710 (было 1 803 и 7 359 медианой); остаток больше одного разбора (`findByUser` на 5 000 — 486 мс) — разобрать вместе с долгом. `getUserStudy` — один разбор; ускорение (кэш или индекс в `StudentJsonRepo`) — C-DEBT-80, триггер «размер `students.json`».

## Удалённые и переписанные тесты

| Фаза | Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| Ф1 | `user.ar.test.ts`: `rename` с `USER_NAME_INVALID` и причинами; `create` с `origin`; «из `never` в `open`»; `user.marks.test.ts`: код и `kind` `USER_NAME_INVALID`, `registerGuest.origin` | отменённое решением 13 поведение | правило имени — `user-name.test.ts`, отказ входа — `INPUT_VALIDATION` в `rename-user.uc.test.ts` |
| Ф1 | `register-guest.uc.test.ts`: пригодное имя очищается, непригодное/пустое/нет → «Без имени» (кроме одного представителя), `directChannel: open` | ветки `UserAr.create` на уровне UC | `user.ar.test.ts` (`create`), `user-name.test.ts`; один представитель проводки остался |
| Ф1 | `user.ar.test.ts`: «всегда `open`» по трём именам, «`blocked` → `open`» | ветка `create` / та же ветка `setDirectChannel` | снимок `create`; «`open` → `blocked`», «из неизвестного» |
| Ф1 | `user.state.test.ts`: приём/отказ picklist `nameSource`, `directChannel`; «Europe/Berlin»; два теста «без `timeZone`» | разбор схемы фреймворком; `TimeZoneVo` | поведение valibot (TST-09); `platform/kernel/src/time-zone.test.ts`; слиты в «старая запись без необязательных полей» |
| Ф1 | `set-direct-channel.uc.test.ts`: `never` → `INPUT_VALIDATION`; `set-time-zone.uc.test.ts`: `Mars/Base` | отказ picklist / `TimeZoneVo` на UC | фреймворк; `platform/kernel/src/time-zone.test.ts` |
| Ф1 | `user.json-repo.test.ts`: новые поля сохраняются; запись без них читается | круговой проход репозитория | «сохраняет и находит пользователя по uuid» (`create` даёт `directChannel`); state-тест старой записи |
| Ф1 | `remove-role-from-user.uc.test.ts`: «последняя роль → GUEST» | ветка Ar | `user.ar.test.ts` «последняя роль снята — остаётся GUEST» |
| Ф1 | четыре UC-теста «меняется только запись субъекта» | субъект из вызова | тест успеха и `USER_NOT_FOUND` с `uuid` субъекта |
| Ф1 | `user-name.test.ts`: граница 2/1, «не строка» | граница, `v.string()` | «Ли»/«Л» в таблицах; фреймворк |
| Ф1 | `user.marks.test.ts`: `nameSource`, `directChannel`, вход `setDirectChannel` | отсутствие `F.sensitive` у перечислений | у перечисления нет чувствительного содержимого |
| Ф1 | `join-community.uc.test.ts`: прочие роли, ключ вне списка; `leave-community.uc.test.ts`: SUBSCRIBER → GUEST, ключ вне списка; `user.community.ar.test.ts`: describe `UserCommunityName` | ветки Ar / приём и отказ picklist (дубли вне брифа, TST-08) | `user.community.ar.test.ts`; поведение valibot |
| Ф2 | `stream.module.student.test.ts`: «состав: агрегаты, UC, две реакции, шесть Job и зависимости» | состав модуля и `dependsOn` | `docs/state` (`docs:gen --check`) и `arch:check` (Р-14, TST-09) |
| Ф2 | `stream.module.student.test.ts`: 5 тестов свойств Def (`visible`, `callers`, `type` у чтений экранов, заявок, `reinstateStudent`, команд занятия) | свойства Def | UI-11/UI-12 в `arch:check`, снимок `docs/state` (DOC-11); гость — `get-stream-progress.uc.test.ts`, `get-student-history.uc.test.ts`; остался тест D-45 (+ `UserStudyDqs`, `UserMentoringDqs`, `StudyCalendar`) |
| Ф2 | `user.module.test.ts` (файл): состав модуля `user` | состав, `dependsOn` | `docs/state` (DOC-11) и `arch:check` (Q-6 брифа `user-study`) |
| Ф2 | `user-study.dqs.test.ts`: «день школы, а не UTC»; «без причины и у завершённой нет `cause`»; «`by_mentor` и `inactivity` различимы» → один тест проброса `cause` | зона в `studyDays`; отсутствие `cause`; таблица исходов | `SchoolDay`, `StudyCalendar`, проводка `get-user-study.uc.test.ts`; строгая строка живой записи; таблица — `student.ar.test.ts` (`studyOutcome`) |
| Ф2 | `user-mentoring.dqs.test.ts`: `completedAt` у идущего, раздельные корзины, «ушёл без причины» (влит в тест порядка), нулевые корзины, число людей по потоку, идентичностей нет | дубли строгих снимков | строгая строка потока без участников, тест порядка корзин, «несколько потоков», «people», строгие формы выходов |
| Ф2 | `get-user-mentoring.uc.test.ts`: «без потоков — пусто» | пустой ответ | `user-mentoring.dqs.test.ts` «потоков нет» |
| Ф2 | `student.ar.test.ts`: `endedAt` у трёх исходов и у старой записи без `completedAt` → один представитель | делегирование к `graduatedAt` | тесты `graduatedAt` |
| Ф2 | `student-progress.dqs.test.ts`: `daysInStudy` «день школы», «завершил — `completedAt`» | зона; конец участия | `SchoolDay`, проводка UC; `endedAt` в `student.ar.test.ts` |
| Ф2 | `study-calendar.test.ts`: границы дня и недели (3), `periodWeeks` — граница недели, точка, вложенный, порядок | границы, копии без нового класса входа | `school-day.test.ts`; «внутри недели», «перекрытие», «разрыв» |
| Ф2 | `school-day.test.ts`: `weekNumber` — понедельник, граница года, UTC, зона | линейна от `dayNumber` | тесты `dayNumber`; остались «пн–вс одна неделя», «вс → пн соседние» |
| Ф2 | `get-student-progress.uc.test.ts`: `awaitsOutcome` «не ждёт»; «у заявки нет `days`» | ветки DQS | `student-progress.dqs.test.ts` (`awaitsOutcome`, `daysInStudy`) |
| Ф2 | `student.json-repo.test.ts`: `findByStreams` с пустым списком | пустой вход `filter` (TST-09) | «несколько потоков, чужой не попадает» |
| Ф3 | `peer-review.module.test.ts` (домен, файл): состав модуля | состав, `dependsOn` | `docs/state` (DOC-11) и `arch:check` (Q-6 брифа `user-study`) |
| Ф3 | `list-my-reviews.uc.test.ts`: «новые наверху», «равные `createdAt` — по `uuid`», «исход автора-ментора не подмешивается» | порядок и снимок | перенесены в `reviews-about.dqs.test.ts` (владелец — DQS) |
| Ф3 | `list-my-reviews.uc.test.ts`: «адресат — вызывающий; ответ — снимки» | адресат и вывод снимков | тест фильтра (`toHaveBeenCalledWith(ME, filter)`), `reviews-about.dqs.test.ts`, вертикаль |
| Ф3 | `scope-reviews.dqs.test.ts`: «снимок студента несёт `authorOutcome`» | сборка снимка | `reviews-about.dqs.test.ts` «снимок: поля…» |
| Ф3 | `reviews-about.dqs.test.ts`: «`received` — число отзывов», два теста пустого набора | счётчик; пустой вход `map`/`Set` | тест `streams` (`{ received: 3, streams: 2 }`); тавтология (testing.md §5.1) |
| Ф3 | `get-user-review-stats.uc.test.ts` «нет отзывов — нули», `list-reviews-about.uc.test.ts` «пустой ответ» | пустой ответ на UC | считает DQS, UC только передаёт |
| Ф3 | `get-review-occasions.uc.test.ts` (файл): `name`, `type` Def | свойства Def | `docs/state` (DOC-11), `arch:check` (TST-09) |
| Ф4 | `open-school.app.test.ts` (файл): состав приложения; «`dependsOn` — только входящие; у dossier пуст» | список модулей, `dependsOn` | `docs/state` (DOC-11), MAN-15 в `arch:check` (Q-6 брифа `user-study`) |
| Ф4 | сгенерированные `messages.module.test.ts` (домен), заготовки тестов Def `send-message`/`get-message` | состав модуля, свойства Def | `docs/state`, `arch:check` (удалены сразу после `gen`) |
| Ф4 | тесты `messages` по ревью: проверки `error.kind`, payload ошибок в UC-тестах (blocked, `USER_NOT_FOUND`), второй `pullEvents()`, «один непробельный символ» | `ErrorDef`; payload правила; стаб; фреймворк; граница regex | `ErrorDef`; `message.rules.test.ts`; тест «фасад запрошен по `toUserId`»; фреймворк; «ровно предел» |

## Для хвостов приёмки

- Ф2: триггер `T-DEBT-25` («правка `backend/stream/src/infra`») сработал — правка `student.json-repo.ts` (`findByStreams`); запись гасит аудит тестов (`T-DEBT-15`, трек `test-audit-u7`) — сверить при слиянии `main`.
- Ф2: второй «понедельник» `frontend/mentoring/logic/src/view-student-history/history-calendar.ts` (`mondayOf`) при `SchoolDay.weekNumber` в домене — выровнять в Ф9 или позже (Q-5 брифа `user-study`).
- Ф2: чужой код с `main` (`31387cf`) — неиспользуемый импорт в `platform/domain/src/user/user/uc/list-users.uc.ts` (biome warn); не правился.
- Ф2: ссылки «Р-N»/«spec Р-14» в старых тестах `stream` (`student.ar.test.ts`, `studyTimeOf (Р-6)`) — вне среза; кандидат в машинную проверку CODE-04 (ревью Ф2).
- Ф4: долг «политика хранения текста сообщений» (Q-1 брифа `messages` → А): срок, удаление, текст `F.sensitive` в offsite-бэкапе (`dmg-data-keeper`), рост `messages.json` (переписывается целиком) — завести в Ф12.
- Ф4: `dmg-core gen` — `gen.package` пишет `dmg-core: ^<version>` из npm (`package-source.ts:100`), а проект ставит пакет из git → `bun install` падает; `gen module` отказывает при существующем каталоге модуля → ломает порядок «Red до `gen`». Кандидаты в `discussion.md` `dmg-core`.
- Ф4: вход брифа Ф10 — текст и имя отправителя в уведомлении только через `MdText` (аудит, info); делегирование: `sendMessage`/`getMessage` не `personal` по `delegation.md` §4 — пересмотреть при подключении делегирования.
- Ф4: smoke `backend/messages/src/messages.module.test.ts` на фейке и `StubFacade`, а `testing.md` §3 велит реальные репозитории — реальный репозиторий покрыт oplog-сценарием сборки (решение брифа).
- Ф2: `testing.md` § 3 и TST-09 `dmg-core` 0.18.0 требуют «один тест состава на модуль», а при `docs.generated` состав держит DOC-11 — в `discussion.md` пакета (вместе с DISC-24).

## Для выкатки

- `bun run backup` перед выкаткой (R1 `dmg-data-keeper`, Ф1): при откате кода новые поля `user` пропадут при следующей записи пользователя; откат руками не чинить.
