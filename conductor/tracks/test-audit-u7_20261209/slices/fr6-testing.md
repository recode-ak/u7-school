# ФР-6 — общие помощники тестов фронт-модулей в `@u7-scl/fe-app/testing`

Трек test-audit-u7, Ф6. Рефакторинг тестового кода: поведение тестов и их число не меняются, прод-код не трогается.

## Что сейчас

Три помощника скопированы по тест-китам фронт-модулей:

| Помощник | Где | Различия копий |
|---|---|---|
| `movedTo(screen, params)` — ожидаемый исход «перешёл на экран» | `courses-catalog.test-kit.ts`, `home-world.test-kit.ts`, `learning-world.test-kit.ts`, `mentoring-world.test-kit.ts`, `streams-world.test-kit.ts` (все в `frontend/<m>/logic/src/`) | нет, тела одинаковые |
| `movedTo(params)` анкеты | `questionnaire-world.test-kit.ts` | своя сигнатура: экран `questionnaire` и `questionnaireId` подставлены |
| `campaignOf(myRole, total, n = 1)` — кампания отзывов из `getMyCampaigns` | `learning-world.test-kit.ts`, `mentoring-world.test-kit.ts` | `subjectId` (`VIEWER` / `STUDENT_USER`); `scopeId` — `streamId(1)` своего кита |
| `private static foreign(module)` — реестр кода чужого модуля, загрузка экрана бросает | `<m>-test-set.test-kit.ts` всех 8 модулей | нет |

## Что сделать

1. В `frontend/app/src/` — тест-киты (суффикс `.test-kit.ts`, как `read-stub.test-kit.ts`), реэкспорт из `frontend/app/src/testing.ts` (вход `./testing` в `package.json` уже есть):
   - `movedTo(screen, params)` — тело как в копиях;
   - `campaignOf(myRole, total, n = 1, extra: Partial<MyCampaignCard> = {})` — поля по умолчанию как в копиях, `subjectId` и `scopeId` — постоянные uuid по умолчанию; если тест зависит от `subjectId`/`scopeId` своего кита — вызывающий передаёт их в `extra` (или кит модуля задаёт их в своём `withCampaigns`, если так проще и короче);
   - реестр кода чужого модуля — класс со статическим методом (проект предпочитает классы с зоной ответственности функциям, имя — на твой выбор, например `ForeignCodes.of(module): CodeLoaders`), тело как у `foreign`.
2. Убрать копии из тест-китов модулей, тесты и `*-test-set.test-kit.ts` импортируют из `@u7-scl/fe-app/testing`.
3. Анкета: свой `movedTo(params)` заменить обёрткой с другим именем поверх общего `movedTo` (например `movedWithin(params)`), вызовы в тестах анкеты переименовать.
4. `frontend/home/logic` и `frontend/school/logic` не зависят от `@u7-scl/fe-app`: добавить `"@u7-scl/fe-app": "workspace:*"` в `dependencies` и выполнить `bun install` (новых npm-пакетов нет, меняется только `bun.lock`). Цикла нет: `fe-app` зависит только от `@u7-scl/domain`, `@u7-scl/ui`, `dmg-*`.

## Границы

- Только `frontend/app/src/` (новые тест-киты, `testing.ts`), `frontend/*/logic/src/**/*.test-kit.ts` и `*.test.ts`, `package.json` двух модулей, `bun.lock`.
- Прод-код, снимки (`__snapshots__`), `conductor/`, `docs/` — не трогать. Не коммитить.
- Имена и тексты тестов (`describe`/`test`) не менять: на них ссылается `summary.md` трека.

## Приёмка

- `grep -rn "function movedTo\|function campaignOf\|function foreign\|const movedTo\|const campaignOf\|const foreign\|static foreign" frontend/*/logic/src` — пусто.
- Число тестов в каждом `frontend/<m>/logic` и в `frontend/app` не изменилось (сравни `bun test` до и после — счёт pass).
- `bun run check` в каждом затронутом пакете зелёный (biome, tsc, тесты); 5 предупреждений biome `noUnusedImports` в чужом коде не трогать.
- Снимки не изменились (`git status` не показывает `__snapshots__`).

## Отчёт

Список файлов, итоговые имена и сигнатуры общих помощников, счёт тестов до/после по пакетам, что пришлось решать (например, `subjectId`/`scopeId` в `campaignOf`).

## Отчёты шагов

### 2026-12-09 — migrator, Sonnet

Готово, отклонений нет. В `frontend/app/src/` добавлены `moved-to.test-kit.ts`, `campaign-of.test-kit.ts`, `foreign-codes.test-kit.ts` (класс `ForeignCodes.of`), все реэкспортируются из `testing.ts`. У анкеты свой помощник называется `movedWithin(params)` и построен на общем `movedTo`. В `campaignOf` `subjectId` и `scopeId` — постоянные uuid по умолчанию; тестам mentoring прежний `STUDENT_USER` не нужен, поэтому `extra` нигде не передаётся. `home` и `school` получили зависимость `@u7-scl/fe-app`. Число тестов во всех 9 пакетах не изменилось, приёмочный grep пуст, снимки те же. Полный `bun run check` — 5058 pass.
