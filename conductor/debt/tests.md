# Долг тестов (`T-DEBT-<n>`)

**Назначение:** найденные, но ещё не почищенные лишние тесты и повторы в тестовом коде. Правила, формат и каталог признаков (Б-1…Б-20) — [README.md](./README.md) §1, §3.

**Последний выданный ID:** T-DEBT-24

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

### T-DEBT-23: польза тестов всех пакетов после переезда — число против качества
- **Файлы:** `**/*.test.ts` — все тесты u7-school; вне репо (пути не проверяются ARC-12) — `~/dev/tools/dmg/dmg-core/**/*.test.ts`, `~/dev/tools/dmg/dmg-ui/**/*.test.ts`. База 2026-11-19: u7-school 3681, `dmg-core` 2082, `dmg-ui` 5025 (рост с 4365 за рефакторинг сторис — +15 %, при заметно меньшем росте поведения).
- **Дублирует:** повторы уровней копятся между фазами: ревью фазы видит diff одной фазы, а транзитная проверка (Б-20) и повтор приёмки (Б-4) складываются из тестов разных фаз. Пример — описание поля `jumpTo.part` с одним ожиданием в `packages/core/src/screen/screen-logic.test.ts` и `packages/core/testing/example/todo/task-list.test.ts` пакета `dmg-ui`; правило предела открытых задач — помощник `Availability.rule`, экран примера, приёмка и `telegram-story`. Частичные чистки — DEBT-UI-54 пакета (−12), T-DEBT-15 (группа «А» u7-school).
- **Решение:** сквозной аудит трёх репо по каталогу §3.1 [README.md](./README.md) с вопросом «какая ошибка уронит только этот тест»: на каждое свойство — тест владельца и один сквозной; итог — число убранных и их список по репо, новые признаки — в каталог. T-DEBT-15 и DEBT-UI-54 входят в аудит.
- **Триггер:** переход последнего контроллера на `dmg-ui` (погашение C-DEBT-58) — конец переезда.

### T-DEBT-24: отключённый вариант беседы — повторы схемы, стража и снимков (`dmg-ui`)
- **Файлы:** вне репо (пути не проверяются ARC-12), `~/dev/tools/dmg/dmg-ui`: `packages/chat-ui/src/conversation/conversation-snapshot-disabled.test.ts` (мусорные записи `disabled`: отрицательный `screen`, `name` не строка, нет `name`/`screen`, `ref` не по шаблону) ↔ `conversation-snapshot.test.ts` (атомы `Count`, `Ref`, `Name`); `packages/tg-bot/testing/telegram-disabled.story.test.ts` (длинная причина ≤ 200) ↔ `conversation-press-disabled.test.ts` (тот же страж `LimitedMessenger`); `packages/tg-bot/testing/example/example-telegram-preview.test.ts` («`callback_data` есть, `disabled` нет») ↔ `telegram-disabled.story.test.ts` и снимки тех же экранов.
- **Дублирует:** Б-1 — атомы схемы и страж ответа уже закреплены у владельца; проверки кнопки — снимком и сценарием. Мусорные записи оставлены по аудиту безопасности (путь отказа на виде `disabled`).
- **Решение:** в аудите T-DEBT-23 — по одному тесту владельца на свойство; мусорные записи свести к одному параметризованному тесту.
- **Триггер:** аудит T-DEBT-23 или следующая правка этих файлов.

