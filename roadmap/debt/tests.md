# Долг тестов (`T-DEBT-<n>`)

**Назначение:** тесты, которые нельзя удалить сразу: уходят вместе с временным кодом (`C-DEBT-<n>`), ждут общего набора или аудита, который ещё не проведён. Лишние и дублирующие тесты в реестр не идут: они удаляются в срезе (TST-08, `testing.md` пакета §5). Формат — [README.md](./README.md) §3, признаки — §3.1.

**Серия:** `T-DEBT-<n>`

**Последний выданный ID:** T-DEBT-27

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
- **Погашает:** трек модуля `dossier` (кандидат в [roadmap/stages.md](../stages.md)).

### T-DEBT-15: аудит тестов по принципу «польза на тест» не проведён (u7-school, `dmg-core`)
- **Файлы:** `runners/assembly/tests/u7-app.test.ts`, `runners/assembly/src/u7-caller-resolver.test.ts`, `backend/*/src/**/uc/*.uc.test.ts`, `runners/u7-bot/tests/e2e/*.e2e.test.ts`, `runners/u7-bot/tests/**/*.integration.test.ts`, `frontend/school/logic/src/explore-school/school-community.scode.test.ts`, `frontend/school/chat/src/explore-school/school-reviews.view.ts`; вне репо (пути не проверяются ARC-12) — `~/dev/tools/dmg/dmg-core/**/*.test.ts`. База 2026-11-19: u7-school 3681, `dmg-core` 2082.
- **Дублирует:** известные случаи u7-school — дубль соседнего теста или дымового вызова (`runners/assembly`); матрица ролей Policy и решения Ar, повторённые в UC (`backend/course`, `backend/stream`, `backend/peer-review`, `backend/questionnaire`, `backend/wish/src/wish/uc/cancel-wish.uc.test.ts`, Б-1); story ↔ integration ↔ e2e в `runners/u7-bot` (Б-4); «UC при открытии не вызываются» в `school-community.scode.test.ts` повторяет `reads` в `scripts/open-school.graph.test.ts` (Б-1). Дубль кода вне границ трека `peer-review-dmg-ui`: подписи исходов автора-студента в `school-reviews.view.ts` — копия `frontend/peer-review/chat/src/shared/review-texts.ts` (второй потребитель — вынос общего, `docs/ux.md` §7). `runners/` без маркеров (56 из 112 файлов) не читался: трек `test-audit_20261116` прошёл только группы «Б» и «В».
- **Решение:** аудит модуль за модулем по каталогу §3.1 с вопросом «какая ошибка уронит только этот тест»: дубль удаляется сразу, каждое удаление — строкой «что защищал → где покрыто / почему не нужно» в `summary.md`; тесты `dmg-core` — в репо пакета. Новых дублей в запись не добавляют: они удаляются в срезе. Часть `dmg-ui` — в треке `dmg-ui-naming`, фаза 3 (удаляет и запись T-DEBT-24).
- **Погашает:** трек `test-audit-u7` ([трек](../../conductor/tracks/test-audit-u7_20261209/); триггер «конец перехода на `dmg-ui`» сработал 2026-12-07, выбор кандидата — Нурболат, `q_5cf7wg0en0`).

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


### T-DEBT-26: копии помощников тест-китов фронт-модулей
- **Файлы:** `frontend/{courses,home,learning,mentoring,streams}/logic/src/*-{world,catalog}.test-kit.ts`, `frontend/*/logic/src/*-test-set.test-kit.ts` — `movedTo` (5 копий), `campaignOf` (`learning`, `mentoring`), `foreign` (7 копий; идея пакета — DISC-UI-15 `dmg-ui`)
- **Дублирует:** ожидание исхода «переход на экран» и кампанию отзывов для мира пишет каждый кит заново; пакеты фронта независимы, общего входа для тестов нет.
- **Решение:** `movedTo` и `campaignOf` — в `@u7-scl/fe-app/testing` (вход `./testing` уже есть); `foreign` — `CodeLoaders.unused(module)` пакета, если DISC-UI-15 решится, иначе туда же.
- **Триггер:** шестая копия `movedTo`, третья `campaignOf` или следующая правка `frontend/app/src/testing.ts`

### T-DEBT-27: пробелы покрытия домена, найденные аудитом Ф4 (мутация не роняет ни одного теста)
- **Файлы:** `platform/domain/src/course/course/course.ar.test.ts` — конструктор `CourseAr` без `v.parse(CourseProgramInvariant…)`; `platform/domain/src/course/module/module.policy.test.ts` — `canSeeUnpublished`: отказ школьному ментору по списку; `platform/kernel/src/local-zone.test.ts` — кандидат `+ DAY_MS` в `parseLocal` (Berlin `2026-10-25T03:30`); `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts` — `likertScores` (вопрос вне пула, нечисловой балл, вес 0), `needsSweep` у `invited`; `platform/domain/src/questionnaire/questionnaire/questionnaire-engine.test.ts` — дубль `answerCode`, «Ошибка валидации вопроса #N», `some`/`every` по `answerCodes`; `platform/domain/src/peer-review/review-campaign/*.test.ts` — `CampaignFactsDqs.myFacts` не автору окна; `platform/domain/src/stream/stream/stream.ar.test.ts` — `wantsTopic()`, `releaseTopic` без темы, `attachTopic` с другим `handle`; `platform/domain/src/stream/stream/stream.state.test.ts` — `enrollmentKey: ''`; `platform/domain/src/stream/group-participant/group-participant.ar.test.ts` — `joinRequest()`, `isJoinApproved`, `isJoinDeclined`, `isExcluded`, `outsiderSince`; `platform/domain/src/stream/group-outsiders.dqs.test.ts` — участник вне списка обхода; `platform/domain/src/stream/stream-members.dqs.test.ts` — `requests()` чужого потока, граница «ровно 7 суток»; `platform/domain/src/stream/snapshot-diff.dqs.test.ts` — `changed` отдельно по проектам и урокам; `platform/domain/src/stream/school-day.test.ts` — високосный год 100/400; `platform/domain/src/stream/student/student.ar.test.ts` — событие `enrolled` у `enroll`, `StudentView.outcome` у заявки (только косвенно); `platform/domain/src/peer-review/review/review.ar.test.ts` — пороги `ReviewTextSchema` (`review.state.ts`) (держит только `backend`); `platform/domain/src/questionnaire/questionnaire/questionnaire-engine.test.ts` — `getPrevious` на коде вне маршрута (дополнено по ревью Ф4)
- **Дублирует:** ничего — пробел, а не дубль: аудит Ф4 (`test-audit-u7`) нового теста не пишет (spec трека, НФТ), находки — в отчётах шагов `inventory/f4/decisions-*.md` трека (до архива) и здесь.
- **Решение:** тест уровня-владельца (`testing.md` пакета § 3) при следующем касании кода; поведение, которое окажется недостижимым, — сузить типом или схемой вместо теста.
- **Триггер:** правка названного прод-кода или его модуля.

