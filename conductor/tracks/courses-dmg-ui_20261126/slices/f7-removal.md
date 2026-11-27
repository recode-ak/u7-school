# Бриф Ф7: удаление старого

Трек — [spec.md](../spec.md) (ФР-9, ФР-11, критерии 1, 7, 8), [plan.md](../plan.md) «Фаза 7», задача «Удаление старого». Режим — «Механика»: удаление кода, ушедшего в Ф3–Ф6, и пересмотр его тестов по TST-08. Бриф — оркестратор (Opus), 2026-11-27. Сверено с кодом: `controllers/courses/**`, `controllers/shared/routes.ts`, `create-ui-app.ts`, `bridge/course-bridge-controller.ts`, `tests/helpers/legacy-school-hub.ts`, 14 e2e с `CoursesController`, `tests/courses/*`.

## Решения брифа

| # | Вопрос | Решение | Почему |
|---|---|---|---|
| У-1 | Что удаляется | `runners/u7-bot/src/controllers/courses/**` целиком: `controller{,.test}.ts`, `course-nav-resolver{,.test}.ts`, `stories/course-catalog.story{,.test}.ts`, `stories/course-catalog.status-mark.test.ts`, `ui-spec.md`; `Routes.course.cancelWishCourse`, `cancelWishModule` | Каталог и желания — `dmg-ui` (Ф3–Ф5), вход — мост `course` (Ф6) |
| У-2 | `Routes.course.wishModule` | Остаётся: это код кнопок `learning` (`shared/buttons.ts`), его читает `CourseBridgeController`. JSDoc — «разбирает мост `course`» вместо «обработчик в course-catalog стори» | П-5 Ф6: код кнопок `learning` не меняется |
| У-3 | `course-dmg.test-kit.ts` | Переносится в `src/controllers/shared/` (имя по NM — автору), импорты потребителей (`learning`, `streams`, `mentor`) — только путь | Им пользуются тесты других контроллеров |
| У-4 | `content-nav.md` | `git mv` → `src/legacy-ui/content-nav/content-nav.md`; из «Используют» — убрать `courses`; ссылки в `learning/ui-spec.md`, `streams/ui-spec.md` — на новый путь; ссылки на `courses/ui-spec.md` в `learning`, `questionnaire` `ui-spec.md` и в самом `content-nav.md` — убрать или заменить на экраны `dmg-ui` (`platform/ui/src/courses/`) | План Ф7 |
| У-5 | Контроллер `course` в сборке теста | Нужен (меню «📖 Курсы», `/help`, код кнопки) — `CourseBridgeController` над `new Handoffs()` (как в боте); не нужен — убрать из списка | Бот собирает `course` от моста |
| У-6 | Тесты поведения старого каталога и желаний | Удалить, если поведение покрыто новым (`frontend/courses/logic/src/**/*.test.ts`, снимки `platform/ui`, `tests/e2e/courses-bridge.e2e.test.ts`, `wish-notifications.e2e`) или отменено (бриф Ф3–Ф6, «Было → станет»; «Следующий модуль» — П-5 Ф6). Пробел — не удалять, в отчёт оркестратору | TST-08 |
| У-7 | Тесты других механизмов, которые идут через старый каталог | Переписать без него, сохранив проверяемое: транспорт (`transport.e2e` P1-36 ×4, P1-39, P1-40) — на другом диалоге старого (`LegacySchoolHub`, каталог потоков: у потоков uuid в кодах); `update-replay.e2e` — `probe`-контроллер теста зовёт тот же UC `createCourseWish`; анкета (`wish-questionnaire.e2e` «анкетная ветка», хелпер `questionnaire-ux.e2e`) — старт анкеты через UC `createCourseWish` анкетного курса (как «Хочу» экрана `courseWish`), дальше — без правок | Ответственность транспорта, повторов и анкеты остаётся у старого механизма |
| У-8 | `tests/courses/wish-legacy-records.integration.test.ts` | Остаётся (не зависит от удаляемого). Каталог `tests/courses/` после удалений — переименовать в `tests/wish/`, если там останется только он | — |
| У-9 | Документы `conductor/` | Не трогать — отдельная задача Ф7 | — |

## Шаги

1. Инвентарь: каждый тест удаляемых файлов и каждый курсовой тест в `tests/e2e/*` и `tests/courses/*` — «оставить / переписать / удалить» с «что защищал → где покрыто». Число тестов до (`CI=true bun test` из корня — итог).
2. Удаление и правки по У-1…У-8.
3. Гейт: `bun run check`, `CI=true bun test`, `grep -rnE "controllers/courses|CoursesController|course-nav-resolver|CourseCatalogStory|cancelWishCourse|cancelWishModule" --include=*.ts --include=*.md runners scripts frontend platform backend` — пусто (кроме `CHANGELOG.md`).

## Отчёты

**migrator (Sonnet), удаление.** Удалено: `controllers/courses/**` (controller, course-nav-resolver, course-catalog.story и их 4 теста, `ui-spec.md`), `tests/e2e/course-catalog.e2e`, `tests/courses/{course-catalog,wish-flow}.integration`, `Routes.course.cancelWishCourse/cancelWishModule`. Перенесено (`git mv`): `course-dmg.test-kit.ts` → `controllers/shared/`, `content-nav.md` → `legacy-ui/content-nav/` (ссылки в ui-spec `learning`/`streams`/`questionnaire`, в самом файле — поправлены), `tests/courses/` → `tests/wish/`. Изменены: 13 e2e без `CoursesController` (admin, curious-showcase, main-menu, mentor-management, pagination, questionnaire-ux, stream-dmg, student-dmg, transport, update-replay, user-notify, wish-questionnaire); `routes.ts` (JSDoc `wishModule`), `learning/stories/hub.ts` (комментарий), 7 тестов — путь импорта кита. Переписаны: transport P1-36/P1-39/P1-40 на каталоге потоков `LegacySchoolHub`; update-replay — зонд `OneWishStory` с UC `createCourseWish`; анкета (wish-questionnaire, questionnaire-ux) — старт через UC `createCourseWish`; main-menu и mentor P4-02 — `CourseBridgeController(new Handoffs())`. Тестов: до 3851, после 3735. `bun run check` — 0 (в т. ч. arch:check), `CI=true bun test` — 0 fail, grep шага 3 пуст. Эскалаций нет.
