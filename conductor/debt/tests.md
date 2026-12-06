# Долг тестов (`T-DEBT-<n>`)

**Назначение:** тесты, которые нельзя удалить сразу: уходят вместе с временным кодом (`C-DEBT-<n>`), ждут общего набора или аудита, который ещё не проведён. Лишние и дублирующие тесты в реестр не идут: они удаляются в срезе (TST-08, `testing.md` пакета §5). Формат — [README.md](./README.md) §3, признаки — §3.1.

**Серия:** `T-DEBT-<n>`

**Последний выданный ID:** T-DEBT-25

---

### T-DEBT-12: версии в собственных репозиториях — копия проверки в каждом json-repo
- **Файлы:** `backend/course/src/infra/*.json-repo.test.ts`, `backend/stream/src/infra/*.json-repo.test.ts`, `backend/user/src/infra/user.json-repo.test.ts`, `backend/peer-review/src/infra/*.json-repo.test.ts`, `backend/questionnaire/src/infra/questionnaire.json-repo.test.ts`, `backend/wish/src/infra/wish.json-repo.test.ts`, `backend/stream/src/stream/uc/sync-stream-content.uc.test.ts` — `VersionConflict` (устаревшая версия, занятый uuid, записи нет), фолбэк `updatedAt`/`version` при чтении, `VERSION_CONFLICT` по `expectedVersion`
- **Дублирует:** `VersionedRepository` — `node_modules/dmg-core/src/app/uow/repository.test.ts`; свои `stored()`/`write()` каждого репозитория платформенный тест не видит, поэтому копии не лишние, но одинаковы.
- **Решение:** общий контрактный набор для наследников `VersionedRepository` (фабрика `describe` в testing-kit `dmg-core`) вместо копий в каждом json-repo. Новый API пакета — решает Нурболат.
- **Триггер:** новый json-repo или трек, меняющий testing-kit `dmg-core`.

### T-DEBT-13: тесты схем-заготовок модуля `dossier` (Б-13)
- **Файлы:** `platform/domain/src/dossier/categories.test.ts`, `platform/domain/src/dossier/scores.test.ts` — тесты `SkillMappingSchema` и `SkillScoreSchema`
- **Дублирует:** не дублирует — схемы `dossier` без потребителей: модуль-заготовка.
- **Решение:** при работе над модулем `dossier` — либо схемы получают потребителя (тесты остаются), либо удаляются вместе с тестами.
- **Погашает:** трек модуля `dossier` (кандидат в [roadmap.md](../roadmap.md)).

### T-DEBT-15: аудит тестов по принципу «польза на тест» не проведён (u7-school, `dmg-core`)
- **Файлы:** `platform/kernel/src/local-zone.test.ts`, `runners/assembly/tests/u7-app.test.ts`, `runners/assembly/src/u7-caller-resolver.test.ts`, `platform/domain/src/course/step/step.state.test.ts`, `platform/domain/src/user/user/user.state.test.ts`, `platform/domain/src/stream/snapshot-diff.dqs.test.ts`, `backend/*/src/**/uc/*.uc.test.ts`, `runners/u7-bot/tests/e2e/*.e2e.test.ts`, `runners/u7-bot/tests/**/*.integration.test.ts`, `runners/u7-bot/src/infra/bot-transport.test.ts`, `frontend/school/logic/src/explore-school/school-community.scode.test.ts`, `frontend/school/chat/src/explore-school/school-reviews.view.ts`; вне репо (пути не проверяются ARC-12) — `~/dev/tools/dmg/dmg-core/**/*.test.ts`. База 2026-11-19: u7-school 3681, `dmg-core` 2082.
- **Дублирует:** известные случаи u7-school — дубль соседнего теста или дымового вызова (`runners/assembly`); копия соседнего теста без нового класса входа (`step.state`, `user.state`, `snapshot-diff.dqs`, Б-6); матрица ролей Policy и решения Ar, повторённые в UC (`backend/course`, `backend/stream`, `backend/peer-review`, `backend/questionnaire`, `backend/wish/src/wish/uc/cancel-wish.uc.test.ts`, Б-1); story ↔ integration ↔ e2e в `runners/u7-bot` (Б-4); «UC при открытии не вызываются» в `school-community.scode.test.ts` повторяет `reads` в `scripts/open-school.graph.test.ts` (Б-1). Дубль кода вне границ трека `peer-review-dmg-ui`: подписи исходов автора-студента в `school-reviews.view.ts` — копия `frontend/peer-review/chat/src/shared/review-texts.ts` (второй потребитель — вынос общего, `docs/ux.md` §7). `runners/` без маркеров (56 из 112 файлов) не читался: трек `test-audit_20261116` прошёл только группы «Б» и «В».
- **Решение:** аудит модуль за модулем по каталогу §3.1 с вопросом «какая ошибка уронит только этот тест»: дубль удаляется сразу, каждое удаление — строкой «что защищал → где покрыто / почему не нужно» в `summary.md`; тесты `dmg-core` — в репо пакета. Новых дублей в запись не добавляют: они удаляются в срезе. Часть `dmg-ui` — в треке `dmg-ui-naming`, фаза 3 (удаляет и запись T-DEBT-24).
- **Триггер:** погашение `C-DEBT-58` (конец перехода на `dmg-ui`) или рост `CI=true bun test` выше 20 с.

### T-DEBT-16: регистрация гостя проверена дважды — старый механизм и половина `dmg-ui`
- **Файлы:** `runners/u7-bot/src/ui/telegram-guests.test.ts` (`TelegramGuests`), `runners/u7-bot/src/ensure-registered.test.ts` (`ensureRegisteredGuest`); сценарий «незнакомый зарегистрирован до приёма» в `runners/u7-bot/src/ui/open-school-bot-story.test.ts` — тот же путь уровнем сборки.
- **Дублирует:** правила регистрации (личный чат, не бот, имя по умолчанию «друг», ник, `TELEGRAM_ID_TAKEN` — успех) живут в двух местах на время перехода бота на `dmg-ui`, тесты повторяют друг друга.
- **Решение:** при удалении старой регистрации (`ensure-registered.ts`) удалить её тест; сценарий сборки оставить, если `telegram-guests.test.ts` покрывает правила, иначе — наоборот.
- **Погашает:** трек «Главное меню и `/start` на `dmg-ui`» ([main-menu-dmg-ui.md](../roadmap/main-menu-dmg-ui.md), Нурболат, 2026-12-06)

### T-DEBT-17: «`dialogOf` сессию не создаёт» — проверка приватного поля
- **Файлы:** `runners/u7-bot/src/infra/bot-transport.test.ts` — тест «dialogOf — … чужую сессию не создаёт» читает приватные `sessions` приведением типа.
- **Дублирует:** не дубль — тест внутренней реализации (TST-09): пустая сессия неизвестного человека не меняет ни ответов, ни записей хранилища, наблюдаемого поведения нет.
- **Решение:** снять тест вместе с методом `dialogOf` при погашении C-DEBT-58; раньше — если появится наблюдаемый признак (запись хранилища, счётчик сессий).
- **Триггер:** погашение долга моста C-DEBT-58 (переход последнего контроллера на `dmg-ui`).

### T-DEBT-18: заглушка хаба школы в тестах старого механизма
- **Файлы:** `runners/u7-bot/tests/helpers/legacy-school-hub.ts` и её потребители — `tests/e2e/{main-menu,transport}.e2e.test.ts`, `tests/helpers/test-bot-transport.test.ts`.
- **Дублирует:** не дубль — тестам старого транспорта нужен «второй диалог», а настоящая школа идёт через мост и беседу `dmg-ui`, которых на `TestBotTransport` нет; путь «Школа → Потоки» ушёл с кнопкой (Ф7 трека `streams-dmg-ui`).
- **Решение:** удалить заглушку со старым механизмом; сценарии потоков уже переехали на `dmg-ui` (`streams-group`, `streams-*` e2e), оставшиеся (`main-menu`, `transport`) — сценарии старого механизма и уходят вместе с мостом.
- **Погашает:** трек «Главное меню и `/start` на `dmg-ui`» ([main-menu-dmg-ui.md](../roadmap/main-menu-dmg-ui.md), Нурболат, 2026-12-06)

### T-DEBT-19: сообщество школы — один сценарий на двух уровнях
- **Файлы:** `runners/u7-bot/src/bridge/transition-bridge.community.test.ts` (роли при вступлении, выходе, добавлении бота; группа студентов → ментору) ↔ `runners/u7-bot/src/ui/open-school-bot-community.test.ts` (R4; прежнее имя — `open-school-community-story.test.ts`) и `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts` («группа студентов: вступление и уход»; было `P4-63` в `group-events.e2e.test.ts` — удалён в Ф6 трека `streams-dmg-ui`); `runners/u7-bot/src/ui/telegram-guests.community.test.ts` («личный чат при заданной группе») ↔ `runners/u7-bot/src/ui/telegram-guests.test.ts` (рядом — `telegram-guests.student-group.test.ts`, Ф6).
- **Дублирует:** Б-4 — тест моста повторяет роли R4, но идёт через диспетчер (ФР-17: группы расходятся по своим механизмам), поэтому пока не лишний; Б-6 — личный чат при заданной группе — копия соседнего теста без нового класса входа.
- **Решение:** при снятии моста оставить R4 и тест развода групп диспетчера, тест моста удалить; «личный чат при заданной группе» удалить при следующей правке `TelegramGuests`.
- **Триггер:** погашение долга моста C-DEBT-58.

### T-DEBT-24: отключённый вариант беседы — повторы схемы, стража и снимков (`dmg-ui`)
- **Файлы:** вне репо (пути не проверяются ARC-12), `~/dev/tools/dmg/dmg-ui`: `packages/chat-ui/src/conversation/conversation-snapshot-disabled.test.ts` (мусорные записи `disabled`: отрицательный `screen`, `name` не строка, нет `name`/`screen`, `ref` не по шаблону) ↔ `conversation-snapshot.test.ts` (атомы `Count`, `Ref`, `Name`); `packages/tg-bot/testing/telegram-disabled.story.test.ts` (длинная причина ≤ 200) ↔ `conversation-press-disabled.test.ts` (тот же страж `LimitedMessenger`); `packages/tg-bot/testing/example/example-telegram-preview.test.ts` («`callback_data` есть, `disabled` нет») ↔ `telegram-disabled.story.test.ts` и снимки тех же экранов.
- **Дублирует:** Б-1 — атомы схемы и страж ответа уже закреплены у владельца; проверки кнопки — снимком и сценарием. Мусорные записи оставлены по аудиту безопасности (путь отказа на виде `disabled`).
- **Решение:** в аудите T-DEBT-15 — по одному тесту владельца на свойство; мусорные записи свести к одному параметризованному тесту.
- **Триггер:** аудит T-DEBT-15 или следующая правка этих файлов.

### T-DEBT-25: дымовой тест модуля `stream` в раннере бота
- **Файлы:** `runners/u7-bot/tests/mentor/mentor.integration.test.ts` — «ментор видит свои потоки» на настоящих репозиториях через сборку бота
- **Дублирует:** чтение `listStreams` ментором покрыто в домене и `mentor-streams.scode.test.ts`; от раннера тест берёт только сборку на JSON-репозиториях — по пирамиде место такого теста в `backend/stream`.
- **Решение:** перенести в `backend/stream` (интеграция UC на json-repo) или удалить, если там уже есть равный; каталог `tests/mentor` раннера уходит.
- **Триггер:** аудит T-DEBT-15 или следующая правка `backend/stream/src/infra`

