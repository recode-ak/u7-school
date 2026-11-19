# Долг тестов (`T-DEBT-<n>`)

**Назначение:** найденные, но ещё не почищенные лишние тесты и повторы в тестовом коде. Правила, формат и каталог признаков (Б-1…Б-19) — [README.md](./README.md) §1, §3.

**Последний выданный ID:** T-DEBT-22

---

### T-DEBT-12: версии в собственных репозиториях — копия проверки в каждом json-repo
- **Файлы:** `modules/course/src/infra/*.json-repo.test.ts`, `modules/stream/src/infra/*.json-repo.test.ts`, `modules/user/src/infra/user.json-repo.test.ts`, `modules/peer-review/src/infra/*.json-repo.test.ts`, `modules/questionnaire/src/infra/questionnaire.json-repo.test.ts`, `modules/wish/src/infra/wish.json-repo.test.ts`, `modules/stream/src/stream/uc/sync-stream-content.uc.test.ts` — `VersionConflict` (устаревшая версия, занятый uuid, записи нет), фолбэк `updatedAt`/`version` при чтении, `VERSION_CONFLICT` по `expectedVersion`
- **Дублирует:** `VersionedRepository` — `node_modules/dmg-core/src/app/uow/repository.test.ts`; свои `stored()`/`write()` каждого репозитория платформенный тест не видит, поэтому копии не лишние, но одинаковы.
- **Решение:** общий контрактный набор для наследников `VersionedRepository` (фабрика `describe` в testing-kit `dmg-core`) вместо копий в каждом json-repo. Новый API пакета — решает Нурболат.
- **Триггер:** новый json-repo или трек, меняющий testing-kit `dmg-core`.

### T-DEBT-13: тесты схем-заготовок модуля `dossier` (Б-13)
- **Файлы:** `domain/src/dossier/categories.test.ts`, `domain/src/dossier/scores.test.ts` — тесты `SkillMappingSchema` и `SkillScoreSchema`
- **Дублирует:** не дублирует — схемы `dossier` без потребителей: модуль-заготовка.
- **Решение:** при работе над модулем `dossier` — либо схемы получают потребителя (тесты остаются), либо удаляются вместе с тестами.
- **Погашает:** трек модуля `dossier` (кандидат в [roadmap.md](../roadmap.md)).

### T-DEBT-15: группа «А» (дубли уровней) и сплошное чтение `runners/` не пройдены
- **Файлы:** `**/*.test.ts` — найденные по пути случаи `А?`:
  - `platform/app/src/zone/local-zone.test.ts`, `platform/app/tests/u7-app.test.ts`, `platform/app/src/u7-caller-resolver.test.ts` — дубль соседнего теста или дымового вызова;
  - `domain/src/course/step/step.state.test.ts`, `domain/src/user/user/user.state.test.ts`, `domain/src/stream/snapshot-diff.dqs.test.ts` — копия соседнего теста без нового класса входа (Б-6);
  - `modules/course/src/lesson/uc/get-lesson.uc.test.ts`, `modules/course/src/step/uc/get-step.uc.test.ts`, `modules/stream/src/stream/uc/*.uc.test.ts`, `modules/peer-review/src/**/uc/*.uc.test.ts`, `modules/questionnaire/src/questionnaire/uc/*.uc.test.ts`, `modules/wish/src/wish/uc/cancel-wish.uc.test.ts` — матрица ролей Policy и решения Ar повторены в UC (Б-1);
  - `runners/u7-bot/tests/e2e/*.e2e.test.ts`, `runners/u7-bot/tests/**/*.integration.test.ts`, `runners/u7-bot/src/infra/bot-transport.test.ts` — story ↔ integration ↔ e2e (Б-4): сжатие UUID, тело шага на уровне урока, `/help`
- **Дублирует:** правила, проверенные уровнем ниже (Ar/Policy/DQS, unit story, транспорт), повторены выше. Трек `test-audit_20261116` проходил только группы «Б» и «В»; `runners/` без маркеров (56 из 112 файлов) не читался.
- **Решение:** отдельный аудит группы «А» парной сверкой уровней (UC ↔ домен, story ↔ integration ↔ e2e) с чтением `runners/` целиком.
- **Триггер:** после трека `dmg-ui` (он перепишет стори и их тесты) или рост `CI=true bun test` выше 20 с.

### T-DEBT-16: регистрация гостя проверена дважды — старый механизм и половина `dmg-ui`
- **Файлы:** `runners/u7-bot/tests/ui/telegram-guests.test.ts` (`TelegramGuests`), `runners/u7-bot/src/ensure-registered.test.ts` (`ensureRegisteredGuest`); сценарий «незнакомый зарегистрирован до приёма» в `runners/u7-bot/tests/ui/open-school-bot.story.test.ts` — тот же путь уровнем сборки.
- **Дублирует:** правила регистрации (личный чат, не бот, имя по умолчанию «друг», ник, `TELEGRAM_ID_TAKEN` — успех) живут в двух местах на время перехода бота на `dmg-ui`, тесты повторяют друг друга.
- **Решение:** при удалении старой регистрации (`ensure-registered.ts`) удалить её тест; сценарий сборки оставить, если `telegram-guests.test.ts` покрывает правила, иначе — наоборот.
- **Триггер:** переход последнего контроллера на `dmg-ui` (погашение долга моста).

### T-DEBT-17: «`dialogOf` сессию не создаёт» — проверка приватного поля
- **Файлы:** `runners/u7-bot/src/infra/bot-transport.test.ts` — тест «dialogOf — … чужую сессию не создаёт» читает приватные `sessions` приведением типа.
- **Дублирует:** не дубль — тест внутренней реализации (TST-09): пустая сессия неизвестного человека не меняет ни ответов, ни записей хранилища, наблюдаемого поведения нет.
- **Решение:** снять тест вместе с методом `dialogOf` при погашении C-DEBT-58; раньше — если появится наблюдаемый признак (запись хранилища, счётчик сессий).
- **Триггер:** погашение долга моста C-DEBT-58 (переход последнего контроллера на `dmg-ui`).

### T-DEBT-18: заглушка хаба школы в тестах старого механизма
- **Файлы:** `runners/u7-bot/tests/helpers/legacy-school-hub.ts` и её потребители — `tests/e2e/{main-menu,pagination,transport,questionnaire-ux,stream-enroll,curious-showcase}.e2e.test.ts`, `tests/helpers/test-bot-transport.test.ts`, `tests/streams/{catalog,view-stream}.integration.test.ts`.
- **Дублирует:** не дубль — тестам старого транспорта нужен «второй диалог» и путь «Школа → Потоки», а настоящая школа идёт через мост и беседу `dmg-ui`, которых на `TestBotTransport` нет.
- **Решение:** удалить заглушку со старым механизмом; e2e этих сценариев переезжают на `dmg-ui` вместе со своими контроллерами.
- **Триггер:** погашение долга моста C-DEBT-58 (переход последнего контроллера на `dmg-ui`).

### T-DEBT-19: сообщество школы — один сценарий на двух уровнях
- **Файлы:** `runners/u7-bot/tests/bridge/school-bridge.community.test.ts` (роли при вступлении, выходе, добавлении бота; группа потока → ментору) ↔ `tests/ui/open-school-community.story.test.ts` (R4) и P4-63 в `tests/e2e/group-events.e2e.test.ts`; `tests/ui/telegram-guests.community.test.ts` («личный чат при заданной группе») ↔ `tests/ui/telegram-guests.test.ts`.
- **Дублирует:** Б-4 — тест моста повторяет роли R4, но идёт через диспетчер (ФР-17: группы расходятся по своим механизмам), поэтому пока не лишний; Б-6 — личный чат при заданной группе — копия соседнего теста без нового класса входа.
- **Решение:** при снятии моста оставить R4 и тест развода групп диспетчера, тест моста удалить; «личный чат при заданной группе» удалить при следующей правке `TelegramGuests`.
- **Триггер:** погашение долга моста C-DEBT-58.

### T-DEBT-20: экран «Сообщество» — «UC не вызываются» повторяет граф
- **Файлы:** `ui/open-school/src/school/school-community.code.test.ts` («UC при открытии не вызываются») ↔ `scripts/open-school.graph.test.ts` (`reads` экрана `schoolCommunity` пуст).
- **Дублирует:** Б-1 — пустые `reads` экрана уже закреплены графом; тест кода повторяет объявление манифеста (TST-09).
- **Решение:** удалить тест кода, если у экрана не появится чтений.
- **Триггер:** следующая правка экрана «Сообщество».

### T-DEBT-22: доступность действия в `dmg-ui` — повторы уровней
- **Файлы** (репо `~/dev/tools/dmg/dmg-ui`):
  - `packages/core/testing/client-domain.test.ts` — «state с сервера после JSON восстанавливается в Ar» ↔ соседний «строка выхода listTasks — state»;
  - `packages/core/src/screen/availability.test.ts` — «основание «своё условие»» и «признак из ответа query UC» ↔ тесты `when` на литералах; настоящий тест основания — `FlagCode` в `screen-instance.test.ts`;
  - `packages/core/src/runtime/screen-instance.test.ts` — «отключённое доступностью действие — unavailable/disabled» ↔ `test.each` «act по действию: отключённое»;
  - `packages/web-ui/src/client/page-client.test.ts` — блок «причина отключённого действия в форме» на `ExampleUiSetDef` ↔ приёмка страницы и `page-form-model.test.ts` (свой у клиента — только сценарий доски `BoardSetDef`);
  - `packages/web-ui/src/view/page-form-model.test.ts` — «Выполнить выбранные» без выбора и блоки «available — по данным / по состоянию экрана» ↔ `testing/example/todo/task-list.test.ts`;
  - `packages/tg-bot/testing/telegram-story.test.ts` — четыре сцены доступности ↔ `chat-ui` `conversation-disabled.test.ts` и приёмка беседы (кода доступности в `tg-bot` нет);
  - два сборщика state: `packages/core/testing/task-state.ts` и `exampleTask` в `testing/example/todo/example-tasks.ts` (слить мешает цикл импорта).
- **Дублирует:** Б-1, Б-4, Б-6 — одно правило доступности проверено на двух уровнях; найдено ревью Ф4 трека `dmg-ui-stories-core_20261119`.
- **Решение:** удалить повтор верхнего уровня, оставив по одному проверяющему свой уровень; сборщики state — свести в один при снятии цикла.
- **Триггер:** Ф7 трека `dmg-ui-stories-core_20261119` (сведение приёмки) или следующая правка этих файлов.
