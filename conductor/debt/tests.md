# Долг тестов (`T-DEBT-<n>`)

**Назначение:** найденные, но ещё не почищенные лишние тесты и повторы в тестовом коде. Правила, формат и каталог признаков (Б-1…Б-19) — [README.md](./README.md) §1, §3.

**Последний выданный ID:** T-DEBT-15

---

### T-DEBT-8: аудит тестов по каталогу признаков
- **Файлы:** все тесты (`**/*.test.ts`, включая `scripts/`)
- **Дублирует:** не проверено — повод: страж `scripts/repo-layout.test.ts` (признак Б-15, некролог удалённых каталогов) ничего не охранял и давал ложный красный `check`; удалён по решению Нурболата.
- **Решение:** пройти тесты по каталогу признаков [README.md](./README.md) §3.1 — прежде всего Б-15 и группа «В» («тест не может упасть»): найденное — чистка сразу или новые записи `T-DEBT-<n>`; новый признак — строкой в §3.1.
- **Погашает:** трек `test-audit_20261116` (группы «Б» и «В» каталога; `runners/` — по маркерам).

### T-DEBT-9: ручные паспорта модулей и графа (Б-7)
- **Файлы:** `domain/src/course/course.module.test.ts`, `domain/src/stream/stream.module.student.test.ts`, `domain/src/user/user.module.test.ts`, `domain/src/peer-review/peer-review.module.test.ts`, `domain/src/questionnaire/questionnaire.module.test.ts`, `domain/src/wish/wish.module.test.ts`, `domain/src/open-school.app.test.ts`, `scripts/open-school.graph.test.ts`, `modules/course/src/course.module.serves.test.ts`, `modules/dossier/src/dossier.module.test.ts` — тесты «паспорт»/«состав» модуля (`normalize`, перечни UC/ER/Job, `dependsOn`, корень графа)
- **Дублирует:** соответствие реализации Def держит `tsc` (`satisfies ModuleMap<typeof …ModuleDef>`), `dependsOn` — `scripts/arch-check.test.ts::граф dependsOn домена` и ARC-04, агрегаты — MAN-13. Сам состав Def (какие UC в модуле) правилом не фиксируется: паспорт падает только от намеренной правки.
- **Решение:** (а) принять `tsc` и `arch:check` держателем — паспорта удалить; (б) оставить один smoke на приложение (`open-school.app.test.ts`), модульные удалить. Предложение — (а). Решает Нурболат.
- **Триггер:** следующая правка состава Def модуля, при которой паспорт переписывается руками.

### T-DEBT-10: отказ схемы платформы на своих полях state и входа (Б-8 без отдельного держателя)
- **Файлы:** `domain/src/course/step/step.state.test.ts`, `domain/src/stream/stream/stream.state.test.ts`, `domain/src/stream/student/student.state.test.ts`, `domain/src/user/user/user.state.test.ts`, `domain/src/peer-review/review-campaign/review-campaign.state.test.ts`, `domain/src/peer-review/review/review.state.test.ts`, `domain/src/wish/wish/wish.state.test.ts`, `platform/app/src/u7-caller-resolver.test.ts`, `modules/stream/src/infra/stream.json-repo.test.ts`, `modules/stream/src/student/uc/complete-student.uc.test.ts`, `modules/stream/src/student/uc/mark-abandoned.uc.test.ts`, `modules/stream/src/stream/uc/read-stream.uc.test.ts`, `modules/questionnaire/src/questionnaire/uc/start-questionnaire.uc.test.ts`, `modules/questionnaire/src/questionnaire/uc/handle-action.uc.test.ts`, `modules/wish/src/wish/uc/cancel-wish.uc.test.ts` — отказ `F.uuid`/`TimeZoneVo`/ISO-даты в конкретном поле, состав `F.picklist`/`v.variant`, `expectedVersion` во входе
- **Дублирует:** механизм полей — `node_modules/dmg-core/src/kernel/fields/fields.test.ts`; но подмена типа поля на `v.string()` роняет только этот тест — проверяется выбор поля модулем, а не платформа. Состав значений `picklist`/`variant` — собственный контракт модуля.
- **Решение:** состав значений `picklist`/`variant` — оставить; отказ `F.uuid`/`TimeZoneVo` в отдельных полях — свести к одному тесту на state или удалить. Корень — правило «Схемы — все поля» (корень 4 каталога README §3.1): правка `testing.md` пакета. Решает Нурболат.
- **Триггер:** правка правила «Схемы — все поля» в `testing.md` пакета `dmg-core` или новый state с таким тестом.

### T-DEBT-11: декларация `callers` проверяется россыпью `UNAUTHORIZED`-тестов
- **Файлы:** `modules/course/src/step/uc/get-snapshot-steps.uc.test.ts`, `modules/stream/src/stream/uc/read-stream.uc.test.ts`, `modules/stream/src/stream/uc/sync-stream-content.uc.test.ts`, `modules/stream/src/stream/uc/get-stream-lesson-steps.uc.test.ts`, `modules/stream/src/stream/uc/get-stream-step.uc.test.ts`, `modules/wish/src/wish/uc/cancel-wish.uc.test.ts`, `modules/wish/src/wish/uc/create-course-wish.uc.test.ts`, `modules/wish/src/wish/uc/create-module-wish.uc.test.ts`, `modules/wish/src/wish/uc/list-user-wishes.uc.test.ts` — гость/`system`/аноним → `UNAUTHORIZED`, `Def.callers` ↔ литерал
- **Дублирует:** механизм `callers` — `node_modules/dmg-core/src/app/use-case/use-case-from-def.test.ts` (:125, :455). Декларацию `callers` в Def держат только эти тесты — это контракт доступа, удалять без замены нельзя.
- **Решение:** заменить один табличный тест `callers` на модуль (или правилом `arch:check` по графу) и удалить россыпь. До решения — оставить.
- **Триггер:** новый UC с `callers`, отличным от умолчания, или правило `arch:check` на `callers`.

### T-DEBT-12: версии в собственных репозиториях — копия проверки в каждом json-repo
- **Файлы:** `modules/course/src/infra/*.json-repo.test.ts`, `modules/stream/src/infra/*.json-repo.test.ts`, `modules/user/src/infra/user.json-repo.test.ts`, `modules/peer-review/src/infra/*.json-repo.test.ts`, `modules/questionnaire/src/infra/questionnaire.json-repo.test.ts`, `modules/wish/src/infra/wish.json-repo.test.ts`, `modules/stream/src/stream/uc/sync-stream-content.uc.test.ts` — `VersionConflict` (устаревшая версия, занятый uuid, записи нет), фолбэк `updatedAt`/`version` при чтении, `VERSION_CONFLICT` по `expectedVersion`
- **Дублирует:** `VersionedRepository` — `node_modules/dmg-core/src/app/uow/repository.test.ts`; свои `stored()`/`write()` каждого репозитория платформенный тест не видит, поэтому копии не лишние, но одинаковы.
- **Решение:** общий контрактный набор для наследников `VersionedRepository` (фабрика `describe` в testing-kit `dmg-core`) вместо копий в каждом json-repo. Новый API пакета — решает Нурболат.
- **Триггер:** новый json-repo или трек, меняющий testing-kit `dmg-core`.

### T-DEBT-13: тесты мёртвых схем (Б-13)
- **Файлы:** `platform/app/src/school/school.test.ts`, `domain/src/dossier/categories.test.ts`, `domain/src/dossier/scores.test.ts` — 8 тестов `SchoolSchema`, по 2–4 теста `SkillMappingSchema`/`SkillScoreSchema`
- **Дублирует:** не дублирует — `SchoolSchema` в проде не вызывается (из неё выводится только тип `School`), схемы `dossier` — заготовка модуля без потребителей.
- **Решение:** `SchoolSchema` — либо валидировать конфиг школы при загрузке, либо оставить тип без схемы и удалить тесты; `dossier` — вместе с треком модуля. Решает Нурболат.
- **Триггер:** трек модуля `dossier` или правка конфигурации школы.

### T-DEBT-14: тесты, которые почти не могут упасть, без держателя (группа «В», спорные)
- **Файлы:** `platform/app/tests/u7-app.test.ts`, `platform/core/src/shared/now.test.ts`, `platform/core/src/shared/markdown.test.ts`, `platform/core/src/ui/bot/bot-ui-story.test.ts`, `platform/core/src/ui/content-nav/presenter.test.ts`, `platform/core/src/ui/ui-app.test.ts`, `platform/core/src/ui/ui-controller.test.ts`, `scripts/domain-arch.test.ts`, `scripts/oplog.test.ts`, `scripts/decisions-numbers.test.ts`, `domain/src/questionnaire/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts`, `domain/src/questionnaire/questionnaire/questionnaire-screen.test.ts`, `domain/src/wish/wish-selection.dqs.test.ts`, `domain/src/wish/wish/wish.ar.test.ts`, `modules/course/src/course/uc/list-courses.uc.test.ts`, `runners/u7-bot/src/core/u7-bot-ui-story.test.ts`, `runners/u7-bot/tests/e2e/pagination.e2e.test.ts`, `runners/u7-bot/tests/helpers/fixture-loader.test.ts`, `runners/u7-bot/tests/worlds/core-education.test.ts` — `toBeDefined` на полях бандла, делегаты билдеров, тип-тест без утверждений, литерал `package.json`, состав раннеров, паспорт Job и формат кнопки, `latest([])`, `'status' in ar` (D-39), тест хелпера и качества фикстур
- **Дублирует:** у части — соседний тест того же файла или платформа (`dialog-cache.test.ts`, `bot-controller.test.ts::ошибка стори → handleError-экран`); у части держателя нет, но и реальной ошибки модуля, которую тест поймал бы один, не видно. `decisions-numbers` охраняет документы, а не код.
- **Решение:** предложение — удалить тавтологии и change-detector'ы (`u7-app.test.ts::отдаёт поля бандла…`, `markdown.test.ts::результат — строка`, `presenter.test.ts::возвращает объект { text, keyboard }`, `ui-app.test.ts::подписка хранит Def события`, `domain-arch.test.ts::раннеры — src каждого runners/*`, `oplog.test.ts::скрипт oplog зарегистрирован`), остальное оставить. Решает Нурболат.
- **Триггер:** разбор долга при закрытии трека `test-audit_20261116`.

### T-DEBT-15: группа «А» (дубли уровней) и сплошное чтение `runners/` не пройдены
- **Файлы:** `**/*.test.ts` — найденные по пути случаи `А?`:
  - `platform/app/src/zone/local-zone.test.ts`, `platform/app/tests/u7-app.test.ts`, `platform/app/src/u7-caller-resolver.test.ts` — дубль соседнего теста или дымового вызова;
  - `domain/src/course/step/step.state.test.ts`, `domain/src/user/user/user.state.test.ts`, `domain/src/stream/snapshot-diff.dqs.test.ts` — копия соседнего теста без нового класса входа (Б-6);
  - `modules/course/src/lesson/uc/get-lesson.uc.test.ts`, `modules/course/src/step/uc/get-step.uc.test.ts`, `modules/stream/src/stream/uc/*.uc.test.ts`, `modules/peer-review/src/**/uc/*.uc.test.ts`, `modules/questionnaire/src/questionnaire/uc/*.uc.test.ts`, `modules/wish/src/wish/uc/cancel-wish.uc.test.ts` — матрица ролей Policy и решения Ar повторены в UC (Б-1);
  - `runners/u7-bot/tests/e2e/*.e2e.test.ts`, `runners/u7-bot/tests/**/*.integration.test.ts`, `runners/u7-bot/src/infra/bot-transport.test.ts` — story ↔ integration ↔ e2e (Б-4): сжатие UUID, тело шага на уровне урока, `/help`
- **Дублирует:** правила, проверенные уровнем ниже (Ar/Policy/DQS, unit story, транспорт), повторены выше. Трек `test-audit_20261116` проходил только группы «Б» и «В»; `runners/` без маркеров (56 из 112 файлов) не читался.
- **Решение:** отдельный аудит группы «А» парной сверкой уровней (UC ↔ домен, story ↔ integration ↔ e2e) с чтением `runners/` целиком.
- **Триггер:** после трека `dmg-ui` (он перепишет стори и их тесты) или рост `CI=true bun test` выше 20 с.
