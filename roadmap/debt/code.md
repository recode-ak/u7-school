# Долг кода (`C-DEBT-<n>`)

**Назначение:** открытые временные нарушения целевой архитектуры в коде u7-school. Правила и формат — [README.md](./README.md) §1–2; проверка — `bun run arch:check`.

**Серия:** `C-DEBT-<n>`

**Последний выданный ID:** C-DEBT-87

---

### C-DEBT-42: `call-uc` — ручной вход без общего устройства
- **Место:** `scripts/call-uc.ts`; с ним (признаком не ловится) `scripts/_app.ts` — сборка `U7App` для скриптов с `mode: 'development'` и школой `TEST_SCHOOL` (UC скриптов школу бота не используют)
- **Признак:** `dbDir: 'data'`
- **Корень:** `scripts/**`
- **Причина:** `call-uc` — разовый вызов UC DMG (лог операций), со своим разбором аргументов и актором по умолчанию; `dbDir: 'data'` захардкожен — проверка на fixtures возможна только из временного каталога (запуск на живом `data/` дописывает строку в `oplog`). Назначение и порядок безопасной работы (бот остановлен, `backup`, `DB_DIR=./data/fixtures`) описаны только в шапке скрипта. Второй ручной вход — интерактивная консоль — вынесен в нерабочую заготовку `~/dev/tools/dmg/dmg-cli`; `call-uc` остаётся до готовности `dmg-cli`.
- **Погашает:** `dmg-cli` (кандидат, заготовка [dmg-cli.md](../dmg-cli.md); этап 4 [roadmap/stages.md](../stages.md)) — общий инструмент над `ApiApp.dispatchByName` (D-54: интерактивная консоль и разовый `call`), проект подключает его своим корнем сборки и резолвером `Caller`
- **Критерий снятия:** один инструмент (или пара с общим ядром) вызывает любой UC по имени (D-54) через корень сборки, `Caller` — через резолвер приложения, каталог данных — из окружения; есть тесты старта и вызова; документ — что это, когда что использовать, как работать с живыми данными безопасно; `scripts/call-uc.ts` удалён или переведён на него

### C-DEBT-46: прямое чтение `manifest.json` менторских файлов в обход API
- **Место:** `scripts/list-lessons.ts`, `scripts/distribute-mentor.ts`
- **Признак:** `manifest\.json`
- **Корень:** `scripts/**`
- **Причина:** менторские шаги не добавлены в уроки через API (`mentorStepIds`), поэтому скрипты читают `mentor-files/manifest.json` с диска.
- **Триггер:** менторские шаги добавляются в уроки через API (`mentorStepIds`) — работа из [roadmap/stages.md](../stages.md) (Нурболат, 2026-11-12)
- **Критерий снятия:** скрипты получают менторские файлы через `get-step` (`kind: 'file'`) по `mentorStepIds`, чтений `manifest.json` с диска нет

### C-DEBT-50: правило «курс модуля» — две ветки по статусу и порядок файла
- **Место:** `platform/domain/src/course/module-courses.dqs.ts` — `firstIncluding` (любой статус) и `firstPublishedIncluding` (опубликованный), выбор первого курса в порядке файла, стартовый модуль — по одному курсу
- **Признак:** `^\s+first(Published)?Including\(`
- **Корень:** `platform/domain/src/course/**`
- **Причина:** поведение v0.2.6 сохранено: UC курса выбирают курс модуля по разным правилам, `getCoursesStartingWithModule` смотрит место модуля в одном курсе, а не в кандидате; расходится только при двух и более курсах с общим модулем (в данных курс один). Единое правило зависит от архивации курсов и истории модулей.
- **Погашает:** трек «История модулей курса» ([course-module-history.md](../course-module-history.md))
- **Критерий снятия:** одно правило выбора курса модуля, `getCoursesStartingWithModule` — по кандидату; методов `firstIncluding`/`firstPublishedIncluding` нет

### C-DEBT-51: каталог курсов — два чтения на каждый модуль при каждом показе
- **Место:** `frontend/courses/logic/src/shared/module-rows.ts` — `ModuleRows.of` (`getModule` + `getModuleSnapshot` на модуль; строки модулей карточек курса и этапа)
- **Признак:** `await read\(GetModuleSnapshotUcDef, \{ moduleId \}\)`
- **Корень:** `frontend/courses/logic/src/**`
- **Причина:** переход каталога на `dmg-ui` (трек `courses-dmg-ui`, Ф4) сохранил прежнее устройство: снимок читается ради числа проектов в строке модуля. Каждый вызов пишет строку в `data/oplog`, карточка курса из 4 модулей — ≈ 8 вызовов на показ.
- **Триггер:** рост числа курсов и модулей или объёма `oplog`, заметный на показе каталога; вариант решения — один `listModules` для заголовков и снимок только на уровне модуля
- **Критерий снятия:** показ карточки курса и этапа — без вызова `getModuleSnapshot` на каждый модуль

### C-DEBT-59: данные школы U7 — в коде сборки
- **Место:** `runners/assembly/src/school/*.ts` — `U7_SCHOOL_STATIC` (название, зона, описание, адрес, телефон, менторы и организаторы школы U7, срок жизни темы потока, срок пересмотра выпускников, основание номера потока `streamNumberBase`), фабрика `createSchool` и `TEST_SCHOOL` поверх неё, `SchoolRoster`, реэкспорт и тест
- **Признак:** `\bU7_SCHOOL_STATIC\b`
- **Причина:** школа на платформе одна (U7, Уральск); её сведения — константа кода, из окружения приходят только группы Telegram (`U7AppEnv`). Менторы и организаторы — тоже код: с трека `streams-group-wizard` (2026-12-02) они источник прав ментора (выжимка «роль в школе» в субъекте, `platform/domain/docs/school.md` §6), правка списка — релиз. Правка адреса или телефона — релиз и выкатка; вторая школа не помещается: `U7App` строит одну `School`, а `U7_SCHOOL_ID` — `schoolId` потоков в данных. `TEST_SCHOOL` (тесты и вход графа) собран той же фабрикой поверх данных U7.
- **Триггер:** вторая школа на платформе или правка сведений школы (адрес, контакты, менторы, описание) без релиза
- **Критерий снятия:** сведения школы приходят в сборку из конфигурации или хранилища (у каждой школы свои), `U7_SCHOOL_STATIC` в коде нет; `TEST_SCHOOL` — фикстура тестового входа, а не данные U7

### C-DEBT-60: CODE-02 не включён на старом коде раннеров
- **Место:** `runners/u7-bot/src/infra/**`, `runners/assembly/src/**` — `#private` и `public` в классах (10 файлов на 2026-12-07: `infra/logger` — 3, `assembly` — 7; старый механизм UI `legacy-ui`, `core`, мост и транспорт удалены треком `questionnaire-redesign`); override CODE-02 в `biome.json` исключает эти каталоги, хотя карта линтера `monorepo` `dmg-core` включает все `runners/*/src`
- **Признак:** `(this\.#|^\s+((static|readonly|async|get|set|override)\s+)*#)[a-zA-Z_]|^\s+public\s`
- **Корень:** `runners/*/src/**`
- **Причина:** до `dmg-core` 0.8.0 проект включал CODE-02 только на домене, kernel, наборе UI и канале бота (`runners/*/src/ui`); карта `monorepo` включает правило на весь код раннеров. Замена `#x` → `private x` — правка кода 46 файлов бота и сборки, а трек `u7-layout` переносит код без правок (spec, «Нефункциональные требования»).
- **Триггер:** первая правка класса в файле Места (его `#`/`public` заменяются, Место сужается)
- **Критерий снятия:** в override CODE-02 нет исключений `!runners/…` — как в карте линтера; признака в Месте нет

### C-DEBT-62: ссылки на требования треков в комментариях кода
- **Место:**
  - `platform/domain/src/{peer-review,stream}/**`, `backend/peer-review/src/**`, `backend/stream/src/**` — 25 мест в 23 файлах на 2026-12-04 (файлы трека `streams-group-wizard` очищены, вместе с формами `ФN`, `ВN`, которых признак не ловит)
- **Признак:** `(ФР|TR|(?<![А-Яа-яЁё])[РПО])-[0-9]+`
- **Корень:** `{platform,backend,frontend,runners}/**/src/**`
- **Причина:** CODE-04 запрещает ссылки на требования трека в коде (`ФР-N`, `TR-N`, `Р-N`, `П-N`, `О-N` в JSDoc и комментариях): после архивации трека номер ведёт в никуда. Ссылки остались от треков переноса модулей и старого механизма UI; найдено ревью Ф1 трека `courses-dmg-ui`, `runners/**` добавлен в Корень треком `main-menu-dmg-ui` (2026-12-07). `[ПО]-<n>` в признаке с `streams-dmg-ui` (2026-11-29): `П-N`/`О-N` — номера брифа и находок трека, часть из них — единственная связь с причиной («почему шаг закрыт политикой»), не требование; проверка ревью — по списку.
- **Триггер:** первая правка файла Места (ссылка заменяется своими словами или `D-NN`, Место сужается)
- **Критерий снятия:** признака в Корне нет; CODE-04 по ссылкам на требования — машинная проверка (кандидат ревьюера)

### C-DEBT-67: `getStream` отдаёт и момент старта, и день и время старта
- **Место:** `platform/domain/src/stream/stream/uc/get-stream.uc.ts` — выход берёт `StreamView` целиком, с `startDate` (момент), рядом с `startDay` и `startTime` (день и время по зоне школы)
- **Признак:** `\.\.\.StreamView\.entries`
- **Корень:** `platform/domain/src/stream/**/uc/**`
- **Причина:** трек `streams-group-wizard` (Ф2, 2026-12-02) перевёл показ дня старта на `startDay`; после ручной проверки 0.8.0 (2026-12-04) старт вводится со временем, и карточка с «Вы записаны» снова форматируют момент `startDate` по зоне места, а уведомлениям в тему (зоны места у них нет) домен отдаёт `startDay` и `startTime`. Читатели момента: карточка (`stream-card.scode.ts`), «Вы записаны» (`stream-enrolled.scode.ts`), отзывы школы (`school-reviews.scode.ts`), карточки отзывов (`review-cards.ts`). Три поля об одном факте — путаница для нового читателя.
- **Триггер:** правка любого из читателей `startDate` из `getStream`
- **Критерий снятия:** у старта одно поле в выходе `getStream` (момент, а уведомлениям — зона места из пакета) или читатели разведены по своим UC; признака в Корне нет

### C-DEBT-68: геттеры полей темы в `StreamAr`
- **Место:** `platform/domain/src/stream/stream/stream.ar.ts` — `topicHandle()`, `topicRemoveAt()` возвращают поля state как есть (DOM-04)
- **Признак:** `topicHandle\(\): |topicRemoveAt\(\): `
- **Корень:** `platform/domain/src/**/*.ar.ts`
- **Причина:** найдено ревью Ф6 трека `streams-group-wizard` (2026-12-03). Ар уже отвечает на вопросы `isTopicDue(at)` и `topicPlace()`; геттеры остались для ER и Job, которым нужен день удаления для текста. Замена — `topicPlace()` и день удаления по аргументу `SchoolDay` — меняет сигнатуру Ar и тесты ER/Job, вне объёма фазы.
- **Триггер:** следующая правка темы потока в `StreamAr` (переименование темы — DISC-OS-18, новое поле темы)
- **Критерий снятия:** читатели берут `topicPlace()` и день удаления методом Ar с `SchoolDay`; геттеров нет; признака в Корне нет

### C-DEBT-73: схема места листания — три копии
- **Место:**
  - `platform/ui/src/courses/shared/browse-data.ts` — `PlaceFields`
  - `platform/ui/src/learning/shared/program-data.ts` — `ProgramPlace`
  - `platform/ui/src/streams/view-stream-students/stream-students.screen.ts` — `place` карточки студентов; позиция и соседи в данных экрана описаны трижды
- **Признак:** `export const PlaceFields = |export const ProgramPlace = |^    place: v\.optional\(`
- **Корень:** `platform/ui/src/**`
- **Причина:** найдено ревью Ф4б трека `mentoring-dmg-ui` (2026-12-07): листание (`ListPlace`, `PlaceData` в `frontend/app`) общее, а схема места в описании экрана — своя у каждого модуля UI. Вынос — общая схема рядом с описанием набора (`platform/ui/src/shared`) и правка трёх экранов со снимками, вне объёма фазы.
- **Триггер:** четвёртый экран с листанием карточек
- **Критерий снятия:** одна схема места, три экрана берут её; признака нет


### C-DEBT-74: правило «ментор школы или админ» — копия в UI
- **Место:** `frontend/home/logic/src/open-menu/home-menu.scode.ts` — доступность двери «🛠️ Менторинг» по `subject.isSchoolMentor() || subject.isAdmin()`
- **Признак:** `\.isSchoolMentor\(\)`
- **Корень:** `frontend/home/**/src/**`
- **Причина:** трек `main-menu-dmg-ui`, Ф2 (2026-12-07): готового правила «ментор школы или админ» в домене нет (`StreamPolicy.rules.canCreate` — только ментор школы, админ не создаёт); узкий `HomeSubject` повторяет прежний `MentorBridgeController`. Копия правила в UI — против D-UI-98; скрытие кнопки — показ, защита остаётся в UC (D-UI-29).
- **Триггер:** следующая правка прав менторинга в домене
- **Критерий снятия:** дверь по `Availability.policy` (правило домена «доступ к менторингу»), `access` у сторис `myStreams`; признака нет

### C-DEBT-75: модуль UI `questionnaire` — единственный пользователь (UI-37)
- **Узел:** `openSchoolUi/questionnaire` — в модуль ведёт только `courses` (экраны анкеты отделены заранее)
- **Правило:** `UI-37`
- **Причина:** трек `questionnaire-redesign` (2026-12-07): анкета — общий модуль по природе. У Лайкерта будут потребители `sendLikertInvite` в других треках — это второй вход. Перенос экранов в `courses` и обратно дважды ломает историю и файлы. Решение Нурболата — свой модуль с записью долга (D-120 `dmg-core`, D-UI-152 `dmg-ui`).
- **Триггер:** второй UI-модуль получает `leads` в `questionnaire`; `arch:check` сообщит «отступление UI-37 не нашло нарушения»
- **Критерий снятия:** у модуля `questionnaire` два и больше пользователей — UI-37 не срабатывает, запись удалена

### C-DEBT-76: две фабрики `StudentAr.enroll` и `StudentAr.request` — выбор в UC
- **Место:** `backend/stream/src/student/uc/enroll-student.uc.ts` — `execute` выбирает фабрику по `stream.isEnrolling()`
- **Признак:** `StudentAr\.request\(`
- **Корень:** `backend/stream/src/student/uc/**`
- **Причина:** трек `stream-late-enrollment`, Ф3 (2026-12-08): фабрики отличаются только статусом и событием, вариант выбирает внешний контекст — ловушка aggregate.md §5 («одна фабрика, вариант во входе»). Чистый путь — вопрос `StreamAr` «вид входа» (набор → запись, идёт → заявка) и одна фабрика; `stream.ar.ts` вне границ Ф3. Ветвление по вопросу Ar в UC допустимо (use-case.md §6), поэтому — долг, не ошибка.
- **Триггер:** следующая правка входа в поток (п. 20а «несколько курсов и школ» или новый вид входа)
- **Критерий снятия:** одна фабрика с видом входа от `StreamAr`; правило `streamOpen` и выбор вида — на одном вопросе потока; признака нет

### C-DEBT-77: уведомления студенту о входе в поток — общая часть копией
- **Место:** `frontend/streams/logic/src/decide-enrollment-request/enrollment-approved.ncode.ts`, `frontend/streams/logic/src/reinstate-student/student-reinstated.ncode.ts` — чтение `GetStreamUcDef` от имени студента, название потока и ссылка на «Вы записаны» повторены; отказ чтения потока отменяет уведомление целиком
- **Признак:** `StreamEnrolledScreenDef\.at\(\{ streamId \}\)`
- **Корень:** `frontend/*/logic/src/**/*.ncode.ts`
- **Причина:** найдено ревью и аудитом Ф6 трека `stream-late-enrollment_20261208` (2026-12-08): две копии по десятку строк, общий класс «часть для студента» (по образцу `StreamStudentCard`) — ещё файл ради двух потребителей.
- **Триггер:** третье уведомление студенту о входе в поток или жалоба «принят, а уведомления не было»
- **Критерий снятия:** общая часть — один класс; отказ чтения потока не отменяет уведомление (текст без названия потока); признака в Месте нет


### C-DEBT-78: вход графа проверок архитектуры — второй источник рядом с `graph.app`
- **Место:** `scripts/domain-arch.ts` — `graphEntry` и импорт `OpenSchoolGraph` заданы путём `scripts/open-school.graph.ts`, а не секцией `graph.app` `.dmg/config.json`
- **Признак:** `scripts/open-school\.graph\.ts`
- **Корень:** `scripts/domain-arch.ts`
- **Причина:** трек `graph-queries_20261208` (2026-12-08): `dmg-core` 0.17.0 ввёл `graph.app` для `graph`, `docs gen` и запросов (D-123), а `ArchApp` (D-97) вход графа по-прежнему получает от проекта; общего чтения конфига для `arch:check` в пакете нет. Пути сейчас совпадают.
- **Триггер:** перенос входа графа или второй вход (приложение UI отдельно); вариант — `ArchApp` берёт вход из `graph.app` в `dmg-core`
- **Критерий снятия:** вход графа проверок архитектуры — из `graph.app`; признака в Месте нет

### C-DEBT-79: `getUser` и `getUsersByIds` отдают полный профиль любому вызывающему
- **Место:** `platform/domain/src/user/user/uc/get-users-by-ids.uc.ts`, `platform/domain/src/user/user/uc/get-user.uc.ts` — `policy: allowAll`, `callers` с `guest`, выход — весь `UserView = UserState` (`user.ar.ts`): `telegramId`, роли, сообщества, зона; экраны берут через `ProfilePerson.of` (`fe-app`, с тестом) только uuid, имя, ник, `nameSource`, `directChannel`
- **Признак:** `policy: allowAll`
- **Корень:** `platform/domain/src/user/user/uc/get-users-by-ids.uc.ts`, `platform/domain/src/user/user/uc/get-user.uc.ts`
- **Причина:** найдено аудитом безопасности правок ручной проверки трека `stream-late-enrollment_20261208` (2026-12-08): список заявителей сужен до ментора потока, но по известному uuid профиль заявителя (и любого пользователя) читает кто угодно. Сейчас UC зовут только экраны с uuid из других ответов — открытой дыры в боте нет, есть лишний выход. Трек `my-profile_20261209` открыл `getUser` экрану профиля (`visible`) — тот же выход по uuid из адреса; публичный вид — правка контракта `user` у ~30 читателей (spec трека, «За рамками»; сводный аудит Ф12).
- **Триггер:** web-канал, внешний API или любой транспорт с прямым вызовом UC; кнопка связи по `telegramId` (`tg://user?id=`); экран или уведомление, кладущее `UserView` в данные мимо `ProfilePerson`. Тогда же `syncNick` и `setDirectChannel` перестают принимать значение от человека (сейчас их зовёт только раннер со значением из апдейта Telegram)
- **Критерий снятия:** чтение чужой записи отдаёт только публичный вид (uuid, имя, ник, `nameSource`, `directChannel`, `createdAt`); `telegramId`, роли и зона — себе и `system`; признака в Месте нет

### C-DEBT-80: JSON-репозиторий записей студентов разбирает весь файл на каждое чтение
- **Место:** `backend/stream/src/infra/student.json-repo.ts` — `rows()`: каждое чтение (`findByUser`, `findByStream`, `findById`, …) и каждая запись читают `students.json` и разбирают valibot все записи; тот же приём в остальных JSON-репозиториях (`backend/*/src/infra`, 16 файлов), но заметен только здесь
- **Признак:** `v\.parse\(Rows, raw\)`
- **Корень:** `backend/stream/src/infra/student.json-repo.ts`
- **Причина:** замер Ф2 трека `my-profile_20261209` (`summary.md` трека, «Замеры»): ~75% времени чтения — разбор valibot всех записей, ~25% — `JSON.parse`. `getUserStudy` (окно «🎓 Учёба», карточка профиля) на 5 000 записей — ~400 мс, на 20 000 — ~1,4–2 с; `getUserMentoring` после `findByStreams` — один разбор плюс `StudentAr.restore` всех R записей потоков ментора и `UserMentoringDqs.participants()` с обходом O(S×R) (S — потоки ментора; разбор Ф9, бриф `achievements` трека): на 5 000 записей при R = 210 — ~0,5 с, при R = 2 100 — 1,0–1,5 с; `streams.findAll` со снимками контента не узкое место (100 потоков × 27 КБ — ~70 мс). Прод (2026-12-09): 104 записи, 1,9 МБ — `getUserMentoring` ~50–120 мс, зовётся только окном «Менторство»; дешёвая правка `participants()` (один проход с группировкой по `streamId`) — вместе со снятием.
- **Триггер:** `students.json` больше ~3 000 записей или 20 МБ; жалоба на задержку карточки профиля
- **Критерий снятия:** чтение записей человека или потока не разбирает весь файл (индекс, кэш или БД); замер `getUserStudy` и `getUserMentoring` (10×30 и ментор с ~2 000 записей) на 5 000 записей — p95 ≤ 300 мс (Ф2 после `findByStreams`: 431 мс и 1,7 с)

### C-DEBT-81: правило достижимости адресата продублировано в UI
- **Место:** `frontend/profile/logic/src/direct-channel-gate.ts` — `DirectChannelGate` ветвится по полю `directChannel` записи (`UserView` = состояние агрегата) рядом с `UserAr.isDirectChannelReachable` домена; отступление от DOM-18 записано в JSDoc класса
- **Признак:** `directChannel === 'blocked'`
- **Корень:** `frontend/*/logic/src/**/*.ts`
- **Причина:** трек `my-profile_20261209`, Ф10: UI не создаёт `Ar`, а вывода `reachable` в контракте `user` нет; правка контракта — вне среза UI. Сервер перепроверяет каждую отправку (`RECIPIENT_UNREACHABLE`), расхождение безопасно.
- **Триггер:** новое состояние признака личного канала (`muted` и т. п.) или правка `UserView`
- **Критерий снятия:** контракт `user` отдаёт `reachable` (или вопрос о достижимости), UI читает его; признака в Месте нет

### C-DEBT-82: слова исхода учёбы в трёх местах фронта
- **Место:** `frontend/profile/chat/src/shared/study-outcome-text.ts`, `frontend/streams/chat/src/choose-next/outcome-words.ts`, `frontend/app/src/study-status-lines.ts` — «пройден», «пройден, но не освоен», «не пройден» и строки статуса записаны трижды
- **Признак:** `пройден, но не освоен`
- **Корень:** `frontend/profile/chat/src/shared/study-outcome-text.ts`, `frontend/streams/chat/src/choose-next/outcome-words.ts`, `frontend/app/src/study-status-lines.ts`
- **Причина:** трек `my-profile_20261209`, Ф8–Ф9: общая таблица — в `fe-app`, а `frontend/streams` правит соседний трек `test-audit-u7`; свести после слияния, чтобы не конфликтовать.
- **Триггер:** слияние `main` с треком `test-audit-u7` или четвёртое место
- **Критерий снятия:** одна таблица слов исхода в `fe-app`, модули берут её; одно место с фразой

### C-DEBT-83: карточка отзыва собирается трижды, листание отзывов школы — своё
- **Место:** `frontend/profile/logic/src/view-profile/profile-review-card.ts` (`ProfileReviewCard`), `frontend/school/logic/src/explore-school/school-reviews.scode.ts` (сборка карточки и самодельное листание по `page` вместо `PageWindow` `fe-app`), `frontend/peer-review/logic/src/read-scope-reviews/review-cards.ts` — три сборки общей `ReviewCard` из снимка отзыва
- **Признак:** `ReviewCard`
- **Корень:** `frontend/profile/logic/src/view-profile/profile-review-card.ts`, `frontend/school/logic/src/explore-school/school-reviews.scode.ts`, `frontend/peer-review/logic/src/read-scope-reviews/review-cards.ts`
- **Причина:** трек `my-profile_20261209`, Ф9 (Q-2 брифа `achievements` → А): сборка из `peer-review` модулю профиля недоступна (UI-30), вынос в общий код трогает `frontend/school` и `frontend/peer-review` соседнего трека `test-audit-u7`.
- **Триггер:** слияние `main` с треком `test-audit-u7` или четвёртая сборка
- **Критерий снятия:** одна сборка `ReviewCard` (в `fe-app` или вход `public.ts` модуля), отзывы школы листаются `PageWindow`

### C-DEBT-84: второй формат человека `GroupPerson` рядом с `PersonLabel`
- **Место:** `frontend/streams/chat/src/student-group/group-person.ts` — «Имя (@ник)» для `groupOutsiders` и уведомлений группы, без пометки временного имени и ссылки ника
- **Признак:** `class GroupPerson`
- **Корень:** `frontend/streams/chat/src/student-group/group-person.ts`
- **Причина:** трек `my-profile_20261209`, Ф11: входы в профиль первой очереди не включали состав группы и уведомления.
- **Триггер:** вторая очередь входов в профиль ([my-profile.md](../my-profile.md) § 2)
- **Критерий снятия:** люди группы — `PersonLabel` и `ContactLinks`; класса нет

### C-DEBT-85: второй счёт недели — `HistoryCalendar.mondayOf`
- **Место:** `frontend/mentoring/logic/src/view-student-history/history-calendar.ts` — понедельник недели по зоне человека рядом с `SchoolDay.weekNumber` домена (номер недели по зоне школы)
- **Признак:** `mondayOf`
- **Корень:** `frontend/*/logic/src/**/*.ts`
- **Причина:** трек `my-profile_20261209`, Ф11 (Р-8 брифа `profile-entries`): операции разные (даты недели по зоне человека и номер недели по зоне школы), `SchoolDay` не в `contract`; свести можно, только если домен отдаст начало недели по зоне.
- **Триггер:** третье место счёта недели или `weekStartOf(day)` в контракте `stream`
- **Критерий снятия:** неделя считается в одном месте; признака в Месте нет

### C-DEBT-86: одноразовая миграция имён
- **Место:** `scripts/user-names-migration.ts`, `platform/domain/src/user/user/user.ar.ts`, `platform/domain/src/user/user/user.ar.test.ts` — `resetName` (с ним без признака: `scripts/migrate-user-names.ts`, `scripts/user-names-migration.types.ts`, тесты скриптов, пункт «`migrate-user-names.ts`» в `docs/ops/data.md`)
- **Признак:** `resetName`
- **Корень:** `{platform,backend}/*/src/**/*.ts`
- **Причина:** трек `my-profile_20261209`, Ф7 (Р-9 брифа `migrate-names`): скрипт нужен один раз — при выкатке трека, по порядку `docs/ops/data.md`.
- **Триггер:** миграция имён применена на проде (выкатка трека `my-profile_20261209`)
- **Критерий снятия:** скрипты, `UserAr.resetName` с тестами и пункт в `docs/ops/data.md` удалены

### C-DEBT-87: источники достижений собираются дважды
- **Место:** `frontend/profile/logic/src/view-profile/profile.scode.ts`, `frontend/profile/logic/src/write-message/profile-message-received.ncode.ts` — четыре чтения (`getUserStudy`, `getUserMentoring`, `listCourses`, `listModules`), флаги достижений и правило «отказ декоративного чтения — без достижения» повторены
- **Признак:** `ProfileAchievements\.of\(`
- **Корень:** `frontend/profile/logic/src/view-profile/profile.scode.ts`, `frontend/profile/logic/src/write-message/profile-message-received.ncode.ts`
- **Причина:** трек `my-profile_20261209`, Ф10–Ф11: общий класс источников окупается с третьим потребителем.
- **Триггер:** третий потребитель достижений (окно, второе уведомление, другой модуль)
- **Критерий снятия:** один класс источников достижений; `ProfileAchievements.of` вызывается в одном месте
