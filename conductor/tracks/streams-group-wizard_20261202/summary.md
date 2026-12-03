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
| Ф3 | бриф | `dmg-tech-lead` Sonnet `high` (+ дельта после ответов) | приёмка П-1…П-12; В-1…В-3 — Нурболат, В-4 (место вызова) — к Ф6 |
| Ф3 | документы до кода | `migrator` flash — $0.09 (`dmg-core` D-117), `dmg-ui-author` flash — $0.15 (D-UI-140…142) | D-UI-140/141 упоминали проект-потребителя — `track-references` красный, переписано оркестратором |
| Ф3 | red | `dmg-test-designer` Sonnet `high`, три части | 0 эскалаций |
| Ф3 | реализация | `dmg-ui-author` flash — $0.27 (сообщество), $0.40 (место), $0.46 (ссылка) | у D-UI-143 автор оставил только заголовок — тело вставил оркестратор из черновика брифа; сканер нейтральности запрещал `url` в ядре — точечное исключение |
| Ф3 | ревью, аудит | `dmg-reviewer` Opus `high`, `dmg-security-auditor` Opus | ревью: регресс UI-18, `CommunityNotices` без сверки тем, TST-08; аудит: эскалация «голый номер темы» → handle `<chat_id>:<thread_id>` (решение оркестратора), строже `ExternalUrl`, узкий `tg://`, `href` в DOM |
| Ф3 | правки, 2 круга | `dmg-ui-author` flash — $0.47 + $0.17 | повторное ревью: UI-41 не видел меток под `nullable`/`union`, два разреза `options`; третье ревью не запускалось — обход меток сверен чтением, на каждый случай тест |
| Ф3 | версии | оркестратор | `dmg-core` 0.11.1, `dmg-ui` 0.13.0 (D-UI-144); опора `dmg-core` в `dmg-ui` осталась `v0.11.0` |
| Ф4 | подъём тегов | оркестратор вместо `migrator` flash | правка — `sed` по 22 `package.json` и 4 метода `BotApi` в трёх адаптерах `u7-bot` по образцу `approveChatJoinRequest` (D-UI-144 (2)); промпт и разбор отчёта flash дороже самой правки; прочие пункты «Что сломано» проект не задели — `check` и `graph` зелёные |
| Ф4 | бриф | `dmg-tech-lead` Sonnet `high`, `dmg-ux` flash — $0.06 | приёмка П-1…П-12: ux прав о своей сторис «Что дальше?» (признаки `frontend-layers.md` п. 7) — В7 черновика отменён; основания по ответам `q_6armcr0q2z`; отчёт ux был обрезан `tail -80` оркестратора — полный текст поднят из журнала pi |
| Ф4.1 | red → домен и прикладной | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.04 | круг один; `check` 4656 |
| Ф4.2 | red → домен → UI | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.06 → `dmg-ui-author` Sonnet | правка red-теста `label` по вопросу `q_e3eucvp7pk` (классификатор отказал субагенту); `check` 4773 |
| Ф4.3 | red → домен → UI | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.18 + $0.04 → `dmg-ui-author` Sonnet | flash упёрся в ARC-02 (хеш пары в домене) — id пары перенесён в прикладной слой; две ошибки red-теста (версии, `undefined`); UI-автор: e2e ждал время в причине отключения — правка e2e оркестратором (П-7); MAN-10/MAN-02 — оркестратор; `check` 4897 |
| Ф4 | ревью, аудит | `dmg-reviewer` Opus, `dmg-security-auditor` Opus | ревью: блокеров нет, ~20 групп лишних тестов (TST-08/09), лимит продублирован в виде; аудит: low — гонка первой пачки слов, утечка на пути `TOO_MANY_ATTEMPTS` не проверена, подбор с нескольких аккаунтов (DISC-OS-15), заместитель (DISC-OS-16) |
| Ф4 | правки, круг один | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.09 → `dmg-ui-author` flash — $0.06 | `record` в Ar с записью пары до студента (закрывает гонку), тексты из констант, чистка тестов; `check` 4831 (−66 тестов: дубли уровня ниже) |
| Ф5 | бриф | `dmg-tech-lead` Sonnet, `dmg-ux` flash — $0.11 | приёмка П-1…П-10: агрегат участника вместо записи на школу (волна заявок на одной записи — конфликты версий без повтора); получатели — только организаторы (spec Р-11); `q_aut709dck4` — Нурболат: принятие организатором — основание без срока; DISC-OS-17 (постоянный вход организатора) |
| Ф5.1 | red → домен и прикладной | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.29 | круг один; факт `admittedByOrganizer` автор сделал необязательным — вернул обязательным оркестратор; `check` 4996 |
| Ф5.2 | red → UI | `dmg-test-designer` Sonnet `high` → `dmg-ui-author` Sonnet | круг один; `RepeatSignals` по участнику, раскладка по NM-01 (red-тесты экранов перенесены); `check` 5121 |
| Ф5.3 | red → query → UI | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.05 → `dmg-ui-author` Sonnet | круги по одному, red не правлен; `check` 5163 |
| Ф5 | ревью, аудит | `dmg-reviewer` Opus, `dmg-security-auditor` Opus | ревью: блокеров нет, 6 major TST-08 (перебор оснований у DCS/DQS/e2e — повтор после брифа red); аудит: **high** — `RepeatSignals` глушил повторный вход исключённого ботом (эхо бана пакет не шлёт) |
| Ф5 | правки, круг один | `dmg-api-author` flash — $0.18 | `joined` не отсеивается, TST-08 (−14 тестов), id участника по школе, `RowLabel`; `check` 5149 |
| Ф6 | бриф | `dmg-tech-lead` Sonnet, `dmg-ux` flash — $0.05 | приёмка П-1…П-8: дата удаления, а не «через N дней» (день считает домен, `SchoolDay`); личное — тем, кто потеряет основание, с темой и без; DISC-OS-18 (переименование темы при правке потока) |
| Ф6.1 | red → домен и прикладной | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.29 | круг один; red-тест round-trip репо (`restore` + `save` в пустую БД → `VersionConflict`, D-36) переписан оркестратором; MAN-06 красный до Job Ф6.2 |
| Ф6.2 | red → порт, ER, Job | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.13 | круг один; flash расширил тип журнала фейка до `string` ради теста — сужен оркестратором; D-41 — второй случай |
| Ф6.3 | red → query → UI и бот | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.04 → `dmg-ui-author` Sonnet | круги по одному; повторная привязка слота в тестовом мире — пересылающий порт в хелпере; ошибка red e2e (поиск по handle фикстуры) — правка оркестратора; `check` 5322 |
| Ф6 | ревью, аудит | `dmg-reviewer` Opus, `dmg-security-auditor` Opus | ревью: блокеров нет, 7 major (D-87 `findTopicsDue` по полям, TST-08 — дубли Ar/UC/DQS/превью, нет теста ветки кода темы); аудит: злоупотреблений нет, 2 warn — тест «система: флаги false», `call-uc.ts` → DISC-OS-19 |
| Ф6 | правки, круг один | `dmg-api-author` Sonnet | D-87, субъект `getStream` без duck typing (`SystemCaller<StreamUser>`), `StreamTopicTitle.ofStream`, один форматтер дня, handle в выходе query — `F.sensitive`, TST-08 (−38 тестов); `check` 5284 |
| Ф7 | бриф | `dmg-tech-lead` Sonnet `high`, `dmg-ux` flash — $0.09 | приёмка П-1…П-10: решение на записях студента, «раз за срок» — агрегат-часы `GroupReviewAr`, выбор на экране — `state` + `toggle`; DISC-OS-14 — отдельный трек, нумератор потоков — Ф7а (Нурболат, `q_0fugfde053`) |
| Ф7.1 | red → домен и прикладной | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.16 | круг один; `visible: true` трёх UC снят до экрана (UI-11) — возвращён в Ф7.3 |
| Ф7.2 | red → агрегат-часы и Job | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.11 | круг один; ключ сборки `groupReviews` (`reviews` занят peer-review) |
| Ф7.3 | red → реакция, уведомление, экран, e2e | `dmg-test-designer` Sonnet `high` → `dmg-ui-author` Sonnet | круг один; реакция — одна запись манифеста, flash не запускался; «выбор сбрасывается» → действующий выбор (пересечение с данными) — DISC-UI-25; `check` 5513 |
| Ф7 | ревью, аудит | `dmg-reviewer` Opus, `dmg-security-auditor` Opus | блокеров нет; общая находка — срок старых записей плыл (`updatedAt` двигают выбор и решения); ревью: отметки не видны в тексте, повтор id → `VERSION_CONFLICT`, `count` ≠ списку экрана, D-45 у двух агрегатов (→ DISC-14 `dmg-core`), TST-08; аудит: выборка до права, срок без проверки |
| Ф7 | правки, круг один | `dmg-api-author` Sonnet | `completedAt` закрепляется при первой записи (без миграции), отметки в виде, повторы id, выборка в `fetch`, `count` = `due`, `DeterministicId`, TST-08 (−48 тестов); `check` 5465, граф 429/681 |
| Ф7а | бриф | `dmg-tech-lead` Sonnet `high`; `dmg-ux` не нужен (меняется только умолчание поля) | агрегат `stream-numerator` на школу, нумератор в UoW раньше потока, query `getNextStreamNumber` `allowAll`; основание 9 — свойство школы (`q_lhwjl3vep8`, по таймауту) |
| Ф7а | red → домен, прикладной, сборка → мастер | `dmg-test-designer` Sonnet `high` → `dmg-api-author` flash — $0.13 → `dmg-ui-author` Sonnet | круг один, red не тронут (`cmp`); `arch:check` UI-11 красный между шагами flash и Sonnet (UC `visible` без экрана) — снят экраном; check 5507, граф 431/683 |
| Ф7а | ревью, правки | `dmg-reviewer` Opus → Sonnet, круг один | блокеров нет; DOM-02 — `issue` вернул `Result` (моя приёмка «обёртка — шум» противоречила правилу), TST-08 −13, `*Collector` → `StreamNumeratorSource`; check 5497 |
| Ф8 | совместимость данных | `dmg-data-keeper` flash — $0.13, 91 ход | расклад верный, сверен по коду; находка — слово старого мастера открытым текстом в `bot/sessions.json`; отклонение: `ls data/` (только каталоги); итог — `slices/f8.md` |
| Ф8 | скрипт миграции, удаление полей | `dmg-test-designer` Sonnet → `migrator` flash — $0.09, 69 ходов | круг один, red не тронут (`cmp`); эскалация flash верна — ARC-04 в red-тесте (импорт `ArDef` мимо контракта), исправил оркестратор; удалено 3 проверки (TST-08: `stream-enrolled` «ссылку потока не читает», 2 `expect` `stream.input`, кейс `stream.sensitive`) |
| Ф8 | инструкция перехода | `migrator` flash — $0.07, 41 ход | лист верен по составу, команды `jq` проверены на фикстурах; оркестратор: порядок (checkout тега до миграции — скрипт есть только в новом коде), смысл засева по коду Job; находка сверки — дефект скрипта прошлого шага: голый id экрана `streamEnroll` вместо полного, фикстуры адресов записи не держат — образцы теста миграции брать из живой формы записи |
| Ф8 | документы u7-school | `migrator` flash — $0.08, 57 ходов | сверено по коду; правка — две кнопки («✏️ Описание», «✏️ Набор»), а не одна форма — flash написал по коду; заготовку снял со ссылками в архивном spec `streams-dmg-ui` и в plan/spec трека (ссылка → текст, иначе `docs:check` красный); оркестратор — формулировки основания номера и кнопки входа |
| Ф8 | приёмка: `documentarian` flash — $0.17, 108 ходов, свежий читатель Sonnet, `dmg-reviewer` Opus, `dmg-security-auditor` Opus | блокеров нет; аудит: неатомарная запись и частичный прогон, пустой прогон в чужом `DB_DIR`, снимок без защиты (`--name=`), токен в аргументах `curl`, checkout без защит `deploy.sh`, порядок отката, текст файла в ошибке разбора; ревью: `SCHOOL_MENTOR_IDS` прежнего кода заменял список — счётчик расхождения до выкатки, `screen.text` превью старого мастера со словом, TST-08; читатель и `documentarian` — неточности `school.md` (поле темы, метка, «пока не решил», кнопка на «Что дальше?»), D-OS-4; находка оркестратора — ~370 строк ID брифа в коде трека (CODE-04) |
| Ф8 | правки скрипта | `migrator` flash — $0.07, 35 ходов | план до записи, атомарная запись с правами, отказ без `streams.json` и на битом файле без текста разбора, `screen` старого мастера; TST-08 −5 тестов; red 8 → green; `check` 5529 |
| Ф8 | правки документов | оркестратор | инструкция: шаги пронумерованы, счётчики менторов (роль и `SCHOOL_MENTOR_IDS` против списка нового тега) — до остановки, права бота через `bun --env-file` без токена в аргументах, защищённые снимки, копия окружения, защиты checkout, сухой прогон вместо `jq`-счётчиков, откат по шагам с потерей записанного после миграции |
| Ф8 | ссылки на бриф в коде (CODE-04) | `migrator` flash — $0.10, 82 хода | ~390 мест в 229 файлах трека (`ФN`, `ВN`, `Р-N`, `П-N`) — ревью фаз их не ловило, признак C-DEBT-62 видит только `[РПО]-N`; flash попутно снял `(трека …)`; оркестратор — неиспользуемый импорт; `check` 5529 |

## Расход DeepSeek

| Фаза | flash, $ |
|---|---|
| Ф1 | 0.36 (реализация 0.24, правки 0.12) |
| Ф2 | 0.67 (ux 0.12, домен+прикладной 0.27, удаление 0.11, правки 0.17) |
| Ф3 | 2.00 (документы 0.24, реализация 1.13 — сообщество 0.27, место 0.40, ссылка 0.46; правки 0.64 — 0.47 + 0.17) |
| Ф4 | 0.53 (ux 0.06; Ф4.1 0.04; Ф4.2 0.06; Ф4.3 0.22 — 0.18 + 0.04; правки ревью 0.15 — 0.09 + 0.06) |
| Ф5 | 0.63 (ux 0.11; Ф5.1 0.29; Ф5.3 0.05; правки ревью 0.18) |
| Ф6 | 0.51 (ux 0.05; Ф6.1 0.29; Ф6.2 0.13; Ф6.3 0.04) |
| Ф7 | 0.36 (ux 0.09; Ф7.1 0.16; Ф7.2 0.11; Ф7.3 и правки — Sonnet) |
| Ф7а | 0.13 (домен, прикладной, сборка; мастер и правки — Sonnet) |
| Ф8 | 0.71 (данные 0.13; скрипт 0.09; инструкция 0.07; документы 0.08; documentarian 0.17; правки скрипта 0.07; ссылки на бриф 0.10) |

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
| Ф3 `dmg-ui`: `capabilities` с `inviteLink` | операция `inviteLink` в возможностях | операция снята (D-UI-141); перечень операций — `capabilities-schema.test.ts` |
| Ф3 `dmg-ui`: `community-notices-story.test.ts` «повтор — один раз», «недоставка — повтор доходит», «тема удалена — warn» | отсев и повтор доставки в место | `community-notices.test.ts`; в сторис — цепочка событие → query → тема и пустой выход |
| Ф3 `dmg-ui`: `telegram-topics-story.test.ts` «General», «нет handle группы», «перевод отказов» | защита General, отказ без группы, коды Bot API | `telegram-community.test.ts`, `community-topics.test.ts`; в сторис — create → rename → remove, повторы, лог |
| Ф3 `dmg-ui`: `telegram-community-story.test.ts:301` отсев повтора реакции | повтор `decline` | сужен до «`decline` дошёл до `declineChatJoinRequest`»; отсев — `communities.test.ts` |
| Ф3 `dmg-ui`: `telegram-keyboard.test.ts` `javascript:`/`data:`/`file:`/пустой хост/пробел/без схемы | отказ небезопасного адреса | `external-url.test.ts`; в клавиатуре — `tg://*` и один представитель |
| Ф3 `dmg-ui`: `telegram-messenger.test.ts:826` «`TELEGRAM_CAPABILITIES` — значения» | пересказ литерала | «проходят `MessengerCapabilitiesSchema` без потерь» + тождество `toBe` |
| Ф3 `dmg-ui`: `community-notices.test.ts` «нет порта» + «запись одна на экземпляр», бросок `handles` + ветка `test.each` | причина `port`, одна запись, бросок `handles` | слиты в два теста, утверждения сохранены |
| Ф3 `dmg-ui`: `message-fit.links.test.ts` «два разреза options» | лимит ссылок и вариантов | переписан: один разрез с суммарной длиной — второй разрез дублировал факт с неверной длиной |
| Ф4.3: `student.rules.test.ts` `enrollmentKeyAccepted`; `stream-enroll.scode.test.ts` счёт адресом, границы `attempts`; e2e «заново после К потоку» | правило слова, счётчик адреса | ветки слова — `StreamAr.acceptsEnrollmentKey`; счёт — `enrollment-attempt.ar.test.ts`, UC; e2e 3/3а/3б — 15 минут на часах |
| Ф4, правки ревью: дубли уровня ниже в UC (`enrollStudent`, `getEnrollmentAttempts`, `getStudentInStream`, `setNextPreference`, `editStream`), `GroupExclusionsDqs`, экранах; тавтологии Def, `label`, констант, схемы адреса | ветки Ar, DQS, фреймворка | тесты Ar, `GroupBasesDqs`, `OwnStudentDqs`; список — отчёт `dmg-test-designer` в `slices/f4.md` «Ревью и аудит фазы» Р-5 |
| Ф5.1: `outsider-watch.dcs.test.ts` | выбор потоков по менторам, студент — тишина | логика отменена (Р-11); тишина при основании — `group-admission.dcs.test.ts` |
| Ф5.1: `stream.ar.test.ts` `StreamAr.noteOutsider` | событие постороннего на потоке | события участника — `group-participant.ar.test.ts` |
| Ф5.1: `stream/uc/accept-group-join.uc.test.ts` | сборка и регистрация в UoW, D-15 двух потоков | `group-participant/uc/accept-group-join.uc.test.ts`; два потока отменены вместе с событием потока |
| Ф5.1: ncode «нет `userId`»; e2e «ментор без профиля» | безымянный участник, получатель-ментор | `userId` обязателен (В6); получатель — организатор: e2e «организатор без профиля» |
| Ф5.3: `stream-enrolled.scode.test.ts` ссылка потока, e2e `GROUP_LINK` в тексте | `telegramGroupInvite` на «Вы записаны» | кнопка по `getGroupInvite` — те же тесты переписаны |
| Ф5 правки: `group-admission.dcs.test.ts` перебор оснований и 4 ветки Ar, `group-outsiders.dqs.test.ts` перебор оснований (−3), e2e `test.each` оснований (−4), `list-group-outsiders.uc.test.ts` «исключённый не показывается» | ветки оснований и Ar на уровне вызывающего | `group-bases.dqs.test.ts`, `group-participant.ar.test.ts`, фильтр — `group-outsiders.dqs.test.ts` |
| Ф5 правки: `accept-group-join.uc.test.ts` «без `userId`»; тесты обрезки в `stream-catalog`/`group-outsiders.scode.test.ts`; `RepeatSignals` «повтор `joined` отсеян» | недостижимая ветка; обрезка подписи; отсев входа | `userId` обязателен; `row-label.test.ts`; поведение изменено по аудиту — `repeat-signals.test.ts` «`joined` после `joined` проходит» |
| Ф6.1: `stream.ar.test.ts` «событий нет»; Ф6.3: `open-school-communities.community.test.ts` «ровно пять», `stream.module.student.test.ts` состав | отменённое поведение; перечисления состава | `stream.ar.topic.test.ts`; «ровно шесть» с `topicRemovalExclusion`; состав +2 query |
| Ф6.1: `get-stream` «system не допущен» | отказ системе | отменено П-2; «система: признаки false» — `get-stream.flags.uc.test.ts` |
| Ф6 правки: `stream.ar.topic.test.ts` (complete без темы, отказ, таблицы `wantsTopic`/`isTopicDue`), `manage-stream.uc.test.ts` (событие, без темы), ветки DQS в тестах UC получателей и исключений, повтор оснований в `toExclude`/`toWarn`, `get-stream.topic.uc.test.ts` (файл; нужное — в `read-stream`), «Bot API не вызван», `school-day` (Токио, граница года, високосный), `u7-app` «порт не привязан», превью «поток завершён (Ф6)» и «есть пример long» (Ф5.2) | дубли Ar/ER/UC/DQS, арифметика `Date.UTC`, CH-01 (машинное) | `stream.ar.test.ts`, ER `create-stream-topic`, `stream.json-repo.test.ts` «findTopicsDue», `stream-topic-leavers.dqs.test.ts`, `read-stream.uc.test.ts`, тест слота и ER, тесты видов и снимки |
| Ф7.3: `open-school-communities.community.test.ts` «ровно шесть», `stream.module.student.test.ts` «пересмотр выпускников» | перечисление состава; флаги Def | «ровно семь» с `alumniRemovalExclusion`; `visible` — `arch:check` (UI-11) |
| Ф7 правки: тавтология JobDef `request-group-review.job.test.ts` (домен), ветки `GroupReviewAr` (−5), дубли Job (−4: пусто, граница дня, «Оставить», круг с меткой), `it.each` статусов Ar, разбор схемы `student.state`, вход и таблицы прав UC (гость, `min`/`max`), «query не пишет», точечные проверки превью Ф7.3 (−5), hint/отказ политики в scode, `school-day` (0 мес., 31 марта), `each` по числу в уведомлении | Def, схемы, фреймворк, дубли DQS/`school-day`/e2e/снимков | тесты Job backend, `group-review.ar.test.ts`, `alumni-review.dqs.test.ts`, `student.json-repo.test.ts` «старая запись», `school-day.test.ts`, e2e `streams-alumni-review`, снимки превью |
| Ф8: `stream-enrolled` «ссылку потока не читает» | экран записи не берёт `telegramGroupInvite` | поля у потока нет — проверять нечего |
| Ф8: 2 `expect` в `stream.input.test.ts`, кейс `stream.sensitive` | метки и вход полей группы потока | поля удалены из `StreamState` |
| Ф8: скрипт «адреса других экранов и draft.form нетронуты» | чужие адреса и форма черновика | соседний тест сверяет снимок целиком `toEqual(cleanConversation())` |
| Ф8: скрипт «updatedAt, version и порядок» → только порядок | `updatedAt`/`version` потока | первый тест сверяет запись целиком |
| Ф8: скрипт CLI «нет ввода», «yes please» | ветка «не y» | та же ветка — «n» и пустой ответ |
| Ф8: скрипт «нет файлов и каталогов — не ошибка» | пустой каталог данных | противоречил отказу без `streams.json`; заменён на «нет каталогов ссылок, бесед и сессий» + тест отказа |
## Решения без ответа (Автопилот, п. 8)

| Вопрос | Варианты | Выбран и почему | Как переиграть |
|---|---|---|---|
| Ф7а, `q_lhwjl3vep8`: откуда «последний номер 9» | A: свойство школы `streamNumberBase` в коде; B: запись `data/streams/stream-numerators.json` в Ф8 | A по таймауту: без действия с живыми данными на выкатке, критерий 12 проверяется в срезе | дёшево до выкатки: файл с `lastNumber: 9`, убрать свойство |
| Ф3, эскалация аудита: голый номер темы Telegram — при смене группы окружения домен удалит или перепишет чужую тему | A: handle `<chat_id>:<thread_id>`, `dmg-ui` сверяет группу; B: домен обнуляет привязки при смене группы | A без вопроса: контракт ещё не выпущен, данных нет, откат дешёвый; B — дополнительно в вводных Ф6 | вернуть номер темы — правка `TelegramCommunity` и D-UI-140 до выпуска потребителя |
| Ф4, `q_6armcr0q2z` 1: «повторить» у не прошедшего модуль — основание остаться в группе? | A: да; B: выбора нет; C: выбор без основания | A по таймауту: выбор не обманывает человека | ветка `GroupBasesDqs`, доступность `wantsRepeat`, тесты |
| Ф4, `q_6armcr0q2z` 2: выпускник потока без темы | A: остаётся до удаления темы ботом / пересмотра; B: нет темы — нет основания | A по таймауту; поздний ответ Нурболата подтвердил A и дал идею ручного списка со сроком — DISC-OS-14 | не переигрывается |
| Ф4: неверное кодовое слово — исход `ok` или правка `dmg-core` «запись при отказе UC» | исход `ok` / правка пакета | исход `ok` без вопроса: один счётчик против нового понятия пакета (бриф Ф4 П-1) | при втором счётчике отказов — предложение в `discussion.md` `dmg-core` |
| Ф3: сканер нейтральности запрещал слово `url` в ядре (`ExternalUrl`) | исключение точной строки реэкспорта / переименовать объект | исключение пары «файл + строка» с тестом соседней строки | переименование объекта — правка экспортов `dmg-ui` |
| Ф4.3: id записи попыток из пары (П-3) — хеш в домене запрещён ARC-02 | A: id выводит прикладной слой (`EnrollmentAttemptId`); B: override `biome.json`; C: свой хеш в домене | A без вопроса: хеш — забота хранения, правило не ослабляется | вернуть id в домен — правка ARC-02 и `create` |
| Ф4.3: время блокировки в причине отключения (П-7) | время в причине / без времени, время печатает вид | без времени: дату форматирует только представление (dmg-ui) | поле данных с готовой строкой — код экрана с зоной места |
| Ф4, ревью: гонка первой пачки слов (аудит low) | исправить сейчас / долг «до web-ui» | исправить: `record` в Ar пишет запись пары при любом исходе, до студента — цена одна запись на зачисление по слову | вернуть «запись только при неудаче» — UC и тест гонки |
| Ф6.3: третья строка личного «темы нет × модуль не пройден» — ux 4.4 говорит «строка варианта 4.3» буквально | буквально / «Чтобы остаться и после пересмотра, выбери «Хочу повторить» — …» | второе: соседний вариант «темы нет» говорит «и после пересмотра», буквальный текст противоречил бы ему | константа в `stream-completed.view.ts` и тесте |
| Ф6.3: тема снята между выбором места и чтением (гонка со сменой группы) | `err(NOT_FOUND)` / новая ошибка «нет живой темы» | `NOT_FOUND` с комментарием: у `NotificationCode` нет «пропустить», новая ошибка ради одного кода дорога; сообщение в чужую тему пакет не пропустит и так | ошибка группы потока вида `conflict` |
| Ф6: `GroupFactsCollector` принимает `userId \| undefined` (ревью: «оправдано слабо») | оставить / `userId: string` и пустой случай у вызывающих / `ofUser(userId)` | оставить: иначе два UC собирают пустые факты руками — то, что сборщик убрал | `ofUser` при следующей правке сборщика |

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
| Ф6 | ревью: `StreamAr.topicHandle()`/`topicRemoveAt()` — геттеры на поля (DOM-04); вместо — `topicPlace()` и день по `SchoolDay`-аргументу | мелкая правка или оставить (Ar начнёт принимать `SchoolDay`) |
| Ф6 | ревью: тест наличия примеров `long`/`markdown` в превью пишется вторую фазу подряд, хотя CH-01 машинное | правило «не писать» в роль `dmg-ui-author` (`discussion.md` `dmg-ui`) |
| Ф6 | аудит (info): гонка ER 🏁 и личного уведомления при теме прежней группы — выпускник получит дату удаления, которого не будет | инструкция смены группы — Ф8 |
| Ф6 | права бота `can_manage_topics`, `can_delete_messages`, группа — форум; живьём не проверено (`MemoryBotApi`) | выкатка Ф8, за Нурболатом |
| Ф7а | ревью: кандидат в машинную проверку — «UC-тест повторяет правило Ar» (TST-08 повторяется от среза к срезу) | `discussion.md` `dmg-core` |
| Ф7а | ревью: суффикс `.collector` в прикладном слое не закреплён в `naming.md` — смысл «сборщик фактов из нескольких портов» | строка в `conductor/architecture/naming.md` |
| Ф7а | неиспользуемый импорт `DismissAlumniUcDef` в `alumni-review.scode.test.ts:4` (Ф7, biome warn) — автоправку в Ф7а отклонил классификатор как вне среза | мелкая правка |
| Ф7а | первый `bun run check` после реализации дал 1 fail, два повтора — 0; упавший тест не установлен | следить за нестабильным тестом |
| Ф8 | кодовое слово мастера — `F.sensitive` (Р-5): лежит в `data/conversations/` и бэкапах; `F.secret` — только с пересмотром Р-5 | `discussion.md` проекта |
