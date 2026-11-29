# План: `streams-dmg-ui_20261127` — контроллер `streams` на `dmg-ui`

[Spec](./spec.md). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), DeepSeek — [deepseek.md](../../architecture/deepseek.md). Гейт фазы — `bun run check`, `arch:check`, `dmg:check`, `graph` без нарушений.

## Модели и усилие

По Р-3 spec: исполнение — DeepSeek flash (`scripts/pi-role.ts <роль>`), контроль — Opus. Общее для каждой фазы:

- **s0 — flash** (`migrator`): выжимка фазы файлом рядом с брифом — инвентарь кода, сценарии старых сторис, правила с ID, Def, импортёры (`deepseek.md` § 4.1, «Баланс»).
- **Бриф — Sonnet** (`dmg-tech-lead`, читает выжимку s0, а не весь код); **приёмка брифа — Opus** (оркестратор).
- **Ревью фазы и аудит — Opus**; правки по ревью — flash, по «нужно» аудита — Sonnet.
- **Два красных круга flash по одной причине — шаг на Sonnet**; по разным — разбор оркестратора (бриф или тесты).
- После каждого запуска flash — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии брифа; строка расхода — в «Пилот ролей» `summary.md` (`deepseek.md` § 5).

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 Основа и спайк сообщества | Спайк — сойдётся ли вторая `Communities` за маршрутизатором по handle без правки пакета; снимает только запуск | Sonnet `high` | — | спайк — Opus; перенос китов, каркас `gen` — flash | — |
| Ф2 Каталог и карточка | Стандарт — новое видимое поведение, права D-72, переход школы | Sonnet | Sonnet `high` | flash (`dmg-ui-author`) | Opus |
| Ф3 Программа модуля | Стандарт — три аудитории, листание | Sonnet | Sonnet | flash (`dmg-ui-author`) | Opus |
| Ф4 Запись и уход | Стандарт — секрет, граница доверия | Sonnet | Sonnet `high` | flash (`dmg-ui-author`) | Opus `high` + аудит |
| Ф5 Уведомления о бездействии | Стандарт — новый query UC домена, уведомления | Sonnet | Sonnet | форма UC — Opus; UC, экраны — flash | Opus |
| Ф6 Группа студентов | Стандарт — сигналы, исключение, маршрут апдейтов, событие без агрегата | Sonnet `high` | Sonnet `high` | flash (`dmg-ui-author`); два красных круга — Sonnet | Opus `high` + аудит |
| Ф7 Мост, удаление, итог | Стандарт (мост) + механика (удаление, документы) | Sonnet | Sonnet (мост) | flash (`migrator`, `dmg-ui-author`, `dmg-data-keeper`); итог — Opus | Opus |

Шаги с риском лишних кругов flash (черновик `dmg-tech-lead`): реализация Ф2–Ф3 (видимое поведение по ролям), Ф6, переписка `inactivity.e2e` (627 строк) в Ф7 — страховка «два круга → Sonnet».

---

## Фаза 1: Основа и спайк сообщества [checkpoint: ff1e34b]

- [x] Task: Базовая линия (s0, flash) — `bun run check`, `CI=true bun test` (тесты, снимки), `bun run graph` (узлы, рёбра), версии `dmg-ui` `0.11.0` / `dmg-core` `0.10.0`; числа — в `summary.md` `929444c`
- [x] Task: Выжимка трека (s0, flash) — инвентарь `controllers/streams/`, сценарии старых сторис, правила с ID, импортёры вне папки (расхождения Р9–Р11 черновика плана), файлом в `slices/` `5c9ecc2`
- [x] Task: Бриф Ф1–Ф2 (`dmg-tech-lead` Sonnet `high`) — вопросы спайка, путь данных экранов (Р-11), «было → стало»; приёмка — Opus — [slices/f1-f2.md](./slices/f1-f2.md)
- [x] Task: Спайк сообщества (Opus, одноразовый тест, код выбрасывается) — сошёлся без правки пакета, вывод — бриф [f1-f2.md](./slices/f1-f2.md) «Прототип» `c5bc136`
    - [x] а) вторая `Communities` для групп потоков за маршрутизатором по handle; `CommunityManifest` принимает отдельный манифест; граф видит оба
    - [x] б) реакция `exclude` на `student.abandoned` с `targets` из query UC; `communities.start()`
    - [x] в) пропуск доставки уведомления по причине снятия (Р-5) — снят чтением (бриф П-16): получатели — query UC с `who`/`cause`, пустой массив
    - [x] г) вывод в бриф; правка пакета нужна — **стоп и вопрос Нурболату** (Р-10)
- [x] Task: Перенос тест-китов `stream-dmg`, `student-dmg` в `controllers/shared/`, 11 импортов (`migrator` flash) `0ba2116`
- [x] Task: Conductor - User Manual Verification 'Фаза 1: Основа и спайк сообщества' (Protocol in workflow.md) `ff1e34b`

**Приёмка:** базовая линия в `summary.md`; ответы а–б спайка с командой и результатом — в брифе; `grep -rn "streams/stories/\(stream\|student\)-dmg" runners` пуст; тестов и снимков не меньше базы; граф без изменений (263/389); гейт зелёный.

## Фаза 2: Каталог и карточка [checkpoint: e2f5ce7]

- [x] Task: Каркас `gen` модуля `streams` (2 сторис Ф2, 3 экрана) и Def, `visible` у UC (бриф П-1, П-4, Q1) (`dmg-ui-author` flash); набор и сборки — руками (Р-12) `2c26079`
- [x] Task: Red (`dmg-test-designer` Sonnet `high`): каталог (фильтры в адресе, легенда), карточка по ролям (зритель, студент, ментор), детали; «набор закрыт → отключено с причиной»; запустить / завершить / в архив с подтверждениями, отказ `STUDENTS_IN_PROGRESS` — причина `2c26079`
- [x] Task: Реализация (`dmg-ui-author` flash): сторис `browseStreams`, `viewStream`; модуль из данных вместо «Fullstack JS» `2c26079`
- [x] Task: Переходы: школа → каталог (выход `streams` — из `LEGACY_EXIT_CODES`), «💬 Отзывы» ↔ «К потоку» (код — из `bridge.codes.ts`, `toStream` — из `LEGACY_EXIT_CODES`), «👥 Студенты» — выход в `mentor`; e2e через старый каталог (`curious-showcase`, `main-menu`, `legacy-school-hub.ts`) — переписать или удалить строкой TST-08 `2c26079`
- [x] Task: Ревью (`dmg-reviewer` Opus); правки — flash `2c26079`
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Каталог и карточка' (Protocol in workflow.md) `e2f5ce7`

**Приёмка:** `scode`-тесты и снимки каталога, карточки по ролям и деталей зелёные; `grep` строк `streams` школы и `toStream` в `LEGACY_EXIT_CODES` пуст; `grep "Fullstack JS" frontend/streams` пуст; гейт зелёный. Закрывает критерии spec 2 (каталог, карточка, детали), 4, 7 (школа, отзывы).

## Фаза 3: Программа модуля [checkpoint: f54c837]

- [x] Task: s0 (flash) — выжимка фазы (`stream-nav-resolver`, `view-stream.status-mark.test.ts`, `legacy-ui/content-nav`) — [slices/s0-f3.md](./slices/s0-f3.md) `897c8e9`
- [x] Task: Бриф Ф3 (`dmg-tech-lead` Sonnet, читает s0); приёмка — Opus — [slices/f3.md](./slices/f3.md)
- [x] Task: Каркас `gen` (4 экрана программы) и Def, `visible` у трёх UC, `projectId` в дереве прогресса (`dmg-ui-author` flash; бриф П-1, П-4, П-11); коммит — вместе с red и реализацией `cd5a27e`
- [x] Task: Red (`dmg-test-designer` Sonnet): проект → урок → шаг, листание соседей; студент — статусы и прогресс, тела только доступных; ментор — все шаги из снимка без статусов; прочие — заголовки; длинный шаг — CH-01 `cd5a27e`
- [x] Task: Реализация (`dmg-ui-author` flash): экраны, `StepBody`, снятие выхода `program` карточки — `to`, `Routes.stream.program`, запись моста (бриф П-12) `cd5a27e`
- [x] Task: Ревью (`dmg-reviewer` Opus); правки — flash `cd5a27e`
- [x] Task: Conductor - User Manual Verification 'Фаза 3: Программа модуля' (Protocol in workflow.md) `f54c837`

**Приёмка:** снимки по трём аудиториям; тест «студент не видит тело недоступного шага»; длинный шаг проходит CH-01 на сборке; гейт зелёный. Закрывает критерий 2 (программа).

## Фаза 4: Запись и уход [checkpoint: 72979c2]

- [x] Task: s0 (flash) — выжимка фазы (запись, `EnrollKeyContext`, правила `enrollStudent`, D-DEBT-10) — [slices/s0-f4.md](./slices/s0-f4.md) `30a6c92`
- [x] Task: Бриф Ф4 (`dmg-tech-lead` Sonnet `high`, читает s0); приёмка — Opus — [slices/f4.md](./slices/f4.md)
- [x] Task: Каркас `gen` (сторис `enrollInStream`, экраны `streamEnroll`, `streamEnrolled`, `streamLeft`) и Def, `visible` у `enrollStudent`/`dropStudent`, правки Def карточки и приглашения, мост и `Routes.stream.enroll` (`dmg-ui-author` flash; бриф П-3, П-10, П-13); коммит — вместе с red и реализацией `413ce78`
- [x] Task: Red (`dmg-test-designer` Sonnet `high`): без слова; верное; неверное с остатком; три неудачи — причина и «К потоку»; слово не в логе, oplog, снимке беседы и адресе; ментору — отказ в своём потоке; «Покинуть учёбу» с подтверждением `413ce78`
- [x] Task: Домен D-DEBT-10 — правило `enrollStudent` (форма — Opus, реализация — flash); запись долга закрыть; политика `getActiveStudent`, мир c2, хэш входа `FileReplayStore` (О-1) `413ce78`
- [x] Task: Реализация (`dmg-ui-author` flash): сторис `enrollInStream`, поле `F.sensitive`, счётчик в адресе (Р-7), «Вы записаны» со ссылкой на группу текстом; переход приглашения `courses` → запись (выход — из `LEGACY_EXIT_CODES`); якорь текста на экране записи — беседе `413ce78`
- [x] Task: Ревью (`dmg-reviewer` Opus `high`) и аудит (`dmg-security-auditor` Opus); правки «нужно» аудита — Sonnet, остальное — flash (правки — flash: «нужно» аудита — одна ветка по решению Нурболата `q_2166fpc3wh`) `ce7194a` `3df3b52` `fc4e928`
    - вход аудита (ревью Ф2): `GetActiveStudentUcDef` — `policy: allowAll` на любой `userId`, с Ф2 ещё и `visible` — живая запись чужого человека по uuid; решить в домене (политика субъекта)
    - вход аудита (бриф Ф3): `GetStudentProgressUcDef` — `allowAll` на любой `studentId`, с Ф3 `visible` — прогресс чужого студента; **решено:** прогресс публичен, `allowAll` осознанно (Нурболат 2026-11-28, `q_5lcfz89kkv`)
- [x] Task: Conductor - User Manual Verification 'Фаза 4: Запись и уход' (Protocol in workflow.md) `72979c2`

**Приёмка:** сценарии критерия 3 тестами; поиск значения слова в oplog и снимках теста пуст; аудит без блокеров; D-DEBT-10 закрыт; гейт зелёный. Закрывает критерии 3, 7 (приглашение).

## Фаза 5: Уведомления о бездействии [checkpoint: a462c70bc]

- [x] Task: s0 (flash) — выжимка фазы (`inactivity.story.ts`, события `student.*`, `ListCourseMentorsUcDef`) — [slices/s0-f5.md](./slices/s0-f5.md) `1825dc4`
- [x] Task: Бриф Ф5 (`dmg-tech-lead` Sonnet, читает s0); приёмка — Opus — [slices/f5.md](./slices/f5.md)
- [x] Task: Домен (`dmg-domain-author` flash; форма — бриф П-1): `listStreamMentors`, `listAbandonmentRecipients` (`system`), `getStudentInactivity`, `AbandonmentRecipientsDqs`, `inactiveDays` публичный; `visible` — в каркасе `6be6cfb`
- [x] Task: Бэкенд (`dmg-api-author` flash): три UC и тесты по образцу `list-course-mentors.uc.test.ts` — вместе с доменом одним запуском `dmg-domain-author` `6be6cfb`
- [x] Task: Каркас `gen` (сторис `manageStream`, экран `removeCandidate`, `NotificationDef` ×4) и Def, `visible` у `markAbandoned`/`getStudentInactivity` (`dmg-ui-author` flash; бриф П-2–П-4); коммит — вместе с red и реализацией `962d519`
- [x] Task: Red (`dmg-test-designer` Sonnet): четыре уведомления Р-5 (примеры, снимки, получатели; без Telegram — пропуск; отказ UC — `warn`), экран кандидата (свежие дни, снятие с подтверждением → карточка); e2e «job → событие → уведомление» на `BridgeWorld` `962d519`
- [x] Task: Реализация (`dmg-ui-author` flash): экран кандидата, `ncode` ×4, виды; дубль доставки — `InactivityStory` сужен до кика (бриф П-7, О-1 → A), `handleCallback` и кик — до Ф7/Ф6 `962d519`
- [x] Task: Ревью (`dmg-reviewer` Opus); правки — flash `962d519`
- [x] Task: Conductor - User Manual Verification 'Фаза 5: Уведомления о бездействии' (Protocol in workflow.md) `a462c70bc`

**Приёмка:** четыре уведомления доходят один раз (тест «без дублей» со старым механизмом); экран кандидата снимает с учёбы; гейт зелёный. Закрывает критерии 5 (уведомления), 2.

## Фаза 6: Группа студентов [checkpoint: 8930ec50d]

> **Р-10 упрощён (2026-11-28, spec):** группа студентов одна на школу (`School.studentGroup`); сигналы «вступил посторонний», «студент покинул» и исключение — по ней. Две `Communities` (школа, студенты) и приём из двух ветвей по handle — без правки пакета (бриф О-3); `handleMessengerEvent` и кик старого механизма удаляются. Бриф — [slices/f6.md](./slices/f6.md).

- [x] Task: s0 (flash) — выжимка фазы — [slices/s0-f6.md](./slices/s0-f6.md) `b6b64075e`
- [x] Task: Бриф Ф6 (`dmg-tech-lead` Sonnet `high`, читает s0); приёмка — Opus (О-1 → A, О-2 → A — Нурболат; О-3 → A) — [slices/f6.md](./slices/f6.md)
- [x] Task: Домен и бэкенд (`dmg-domain-author` flash; форма — бриф П-2 с правкой приёмки): `outsiderJoinedGroup` на потоке, `leftGroup` на записи студента, `acceptGroupJoin`, `acceptGroupLeave`, `listGroupExclusions`, `OutsiderWatchDqs`; удалить `findStreamByTelegramGroup` `38550f5`
- [x] Task: Каркас `gen` (два `NotificationDef`), манифест группы студентов, `OPEN_SCHOOL_COMMUNITIES`, тексты Ф5 про «группу потока» (`dmg-ui-author` flash; бриф П-1, П-4, П-8); коммит — вместе с red и реализацией `38550f5`
- [x] Task: Red (`dmg-test-designer` Sonnet `high`): вступил студент — тишина; вступил посторонний — ментору (имя и ник из профиля, без профиля — без имени); студент ушёл — ментору; исключение при любом уходе (сам, ментор, бездействие); повторный апдейт — один раз; сообщество школы — как раньше; мост: группа студентов → `openSchool`, ключ очереди; `TelegramGuests` в группе студентов; тесты — по таблице TST-08 `38550f5`
- [x] Task: Реализация (`dmg-ui-author` flash; два красных круга по одной причине — Sonnet): `ncode` ×2, виды, `StudentGroupCommunity`, `OpenSchoolCommunities`, сборка двух `Communities` и `start()`/`close()` реакций, `TelegramGuests`, мост (`update-routes`, `bot-dispatcher`, `main.ts`, `studentChat`); удалить `handleMessengerEvent`, подписку и кик `InactivityStory` `38550f5`
- [x] Task: Ревью (`dmg-reviewer` Opus `high`) и аудит (`dmg-security-auditor` Opus: сигналы группы, недоверенный ввод, регистрация постороннего, спам ментору); правки «нужно» аудита — Sonnet `30ebfc6`
- [x] Task: Conductor - User Manual Verification 'Фаза 6: Группа студентов' (Protocol in workflow.md) `8930ec50d`

**Приёмка:** тесты сигналов и исключения зелёные; тесты сообщества школы не менялись и зелёные; `arch:check` без CH-нарушений; `handleMessengerEvent` и кик старого механизма удалены (grep); аудит без блокеров; гейт зелёный. Закрывает критерии 5 (исключение), 6.

## Фаза 7: Мост, удаление, итог [checkpoint: 43a3e8e7d]

- [x] Task: s0 (flash) — выжимка фазы: таблица TST-08 по 17 тестовым файлам, собирающим контроллер (+ `create-ui-app.ts`), и e2e потоков — [slices/s0-f7.md](./slices/s0-f7.md) `a4990ba`
- [x] Task: Бриф Ф7 (`dmg-tech-lead` Sonnet `high`, читает s0); приёмка — Opus (П-7, П-9 с правкой; О-1 — `q_ox6994lri4`, ждёт Нурболата; О-2 → A) — [slices/f7.md](./slices/f7.md) `a4990ba`
- [x] Task: Мост — red (`dmg-test-designer` Sonnet), реализация (`dmg-ui-author` flash): входы старых кодов (каталог, карточка, программа, детали, запись, уход, снятие) → ближайший экран; выходы «👥 Студенты», «⬅️ К моим потокам»; `/link`; в `mentor` — удалить `ViewStreamMentorStory`, `ActivateStreamStory` с тестами, кнопки «Мои потоки» и «К потоку» — на код карточки (Р-13) `ceccca0`
- [x] Task: Данные (`dmg-data-keeper` flash): сессии `data/bot` с якорями `streams` и ожидающим вводом слова, снимки `data/conversations/` `660b4a1`
- [x] Task: Удаление (`migrator` flash): `StreamsController`, сторис, `stream-nav-resolver`, `Routes.stream*`, опция в `create-ui-app.ts`, `ui-spec.md` (S09 — в [заготовку п. 12а](../../roadmap/streams-group-wizard.md)); тесты — по таблице TST-08, строка на каждое удаление `660b4a1`
- [x] Task: Вынос общего кода фронта `courses` ↔ `streams` (D-OS-8; Нурболат 2026-11-28, `q_ayam1w1k8m` → B): форма пакета — бриф Ф7 по списку копий `summary.md` «Хвосты»; исполнение — flash `92f8504`, `951c7cd`
- [x] Task: Ревью (`dmg-reviewer` Opus); правки — flash `843ac26`
- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии, триаж красных (`workflow.md`, «Финальный гейт») `843ac26` (4339 / 0, 147 снимков)
- [x] Task: Документы (flash по списку, сверка — Opus): `controllers-transition.md`, `controller-to-dmg-ui.md`, `docs/ux.md` (если появилась концепция), `agent-roles.md`, `deepseek.md` и `token-economy.md` — итог распределения Р-3 `6ba9efe`
- [x] Task: `summary.md` (Opus): «было → стало», «чего мост не воспроизводит», таблица TST-08, расход моделей по шагам, чек-лист ручной проверки на тестовом мире; хвосты приёмки — `summary-tails.md`
- [x] Task: Conductor - User Manual Verification 'Фаза 7: Мост, удаление, итог' (Protocol in workflow.md) `43a3e8e7d`

**Приёмка:** `grep -rn "controllers/streams\|StreamsController" --include=*.ts . | grep -v node_modules` пуст; e2e моста «Мои потоки → карточка → назад» зелёный; число тестов сверено с базой, падение объяснено TST-08; `summary.md` по критерию 9; гейт зелёный. Закрывает критерии 1, 7 (мост), 8, 9.

## Покрытие spec

| Критерий | Фаза |
|---|---|
| 1 `grep` пуст | Ф7 |
| 2 сценарии тестами и снимками | Ф2, Ф3, Ф4, Ф5; e2e моста — Ф7 |
| 3 запись и секрет | Ф4 |
| 4 запуск, завершение, архив | Ф2 |
| 5 уведомления, снятие, исключение | Ф5, Ф6 |
| 6 события группы ментору | Ф6 |
| 7 переходы и мост | Ф2, Ф4, Ф7 |
| 8 гейт и граф | каждая фаза; итог — Ф7 |
| 9 `summary.md` | Ф7 |

## Риски

- Ф6: модель упрощена — одна группа школы; правка пакета не потребовалась (бриф Ф6 П-1, О-3).
- Переключение школы на каталог в Ф2 ломает e2e через старый каталог — переписка в той же фазе.
- Ф7 велика (18 файлов тестов и мост): бриф покажет больше дня — разделить на «мост» и «удаление и итог».
- Живые данные: ввод кодового слова в старых сессиях; `data/streams/` не меняется; выкатка — общим релизом этапа 3.
