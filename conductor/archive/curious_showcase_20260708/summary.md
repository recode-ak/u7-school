# Трек: Витрина для любопытного — Итоговый отчёт

**Цель:** Дать гостям/кандидатам полную картину школы для принятия решения о записи.

---

## Выполненные задачи

### Фаза 1: Архитектурный рефакторинг
- Создан `CourseController` в пакете `course` (отдельный контроллер для UI курсов)
- `CourseCatalogStory` перенесён из stream в course
- CourseController зарегистрирован в `BotRouter` через `api-app.ts`

### Фаза 2: Программа курса (drill-down)
- Реализован S00b — drill-down этап→модуль→проект→урок→заголовки шагов (curious-уровень)
- `get-module-snapshot` + `get-steps-by-lessons` для структуры и заголовков
- Лимит 4096 символов с обрезкой

### Фаза 3: Curious-режим S02 («Потоки курсов»)
- Убраны lifecycle-кнопки ментора (Запустить/Завершить/Архив) из `ViewStreamStory`
- Снято ограничение `enrollment` — «Программа курса» и «Детали» видны на любом статусе
- Менторские хендлеры вынесены в `ViewStreamMentorStory` (describe.skip, трек `mentor_tools_20260713`)
- «📚 Наши потоки» → «📚 Потоки курсов»
- Строчка «📚 Курс: Fullstack JS» в теле карточки (техдолг, ждёт `courseId` в Stream)

### Фаза 4: Прозрачность студентов (S07/S08)
- S07/S08 доступны GUEST/CANDIDATE (код уже был публичным)
- Кнопки действий — только ментору/админу

### Фаза 5: E2E + рефакторинг UI
- 13 E2E-тестов сквозного пути гостя через витрину
- Единая 5-уровневая иерархия drill-down (курсы→этапы→модули→проекты→уроки+шаги)
  - Убрана карточка S00a — клик сразу на этапы
  - Префиксы на всех уровнях: «Курс: ...», «Этап: ...», «Модуль: ...», «Проект: ...», «Урок: ...»
  - Эмодзи: 📖 программы, 📚 потоки, 🎓 моя учёба, 🗂️ этапы, 📦 модули, 📁 проекты, 📝 уроки
  - Шаги ограничены 3 на урок + многоточие
  - Кнопки «Назад» по иерархии: «Назад к курсам школы» → «Назад к курсу» → «Назад к этапу» → «Назад к модулю»

### Рефакторинг инфраструктуры
- `description` в `MainMenuAction` вместо отдельного `handleHelpDescription`
- `BotRouter.collectHelp` → `collectMainMenu` (единый сортированный источник)
- Удалён `handleHelpStart` из BotController и OnboardingController

---

## Созданные/изменённые файлы

| Файл | Тип изменения |
|------|---------------|
| `packages/course/src/ui/bot/controller/course-controller.ts` | Создан |
| `packages/course/src/ui/bot/stories/course-catalog.story.ts` | Полностью переписан (5 уровней) |
| `packages/stream/src/ui/bot/stories/view-stream.story.ts` | Curious-режим, метод `#handleProgram` |
| `packages/stream/src/ui/bot/stories/view-stream-mentor.story.ts` | Создан (describe.skip) |
| `packages/stream/src/ui/bot/stories/catalog.story.ts` | Переименован, `description` |
| `packages/stream/src/ui/bot/stories/learning.story.ts` | `description` |
| `packages/stream/src/ui/bot/stories/create-stream.story.ts` | `description` |
| `packages/app/src/ui/stories/community.story.ts` | `description` |
| `packages/app/src/ui/app-controller.ts` | Удалён `handleHelpStart` |
| `packages/onboarding/src/ui/bot/controller/onboarding-controller.ts` | `description`, удалён `handleHelpStart` |
| `packages/core/src/ui/bot/types.ts` | `description?: string` в MainMenuAction |
| `packages/core/src/ui/bot/bot-user-story.ts` | Удалён `handleHelpDescription` |
| `packages/core/src/ui/bot/controller/bot-controller.ts` | Удалён `handleHelpStart` |
| `packages/core/src/ui/bot/router/bot-router.ts` | `collectHelp` через `collectMainMenu` |
| `apps/u7-bot/src/api-app.ts` | CourseController в BotRouter |
| `apps/u7-bot/scripts/seed-fixtures.ts` | `courses.json` в dev-фикстуры |
| `tests/bot/e2e/curious-showcase.e2e.test.ts` | Создан (13 тестов) |
| `tests/bot/e2e/main-menu.e2e.test.ts` | CourseController в роутер |
| `tests/bot/integration/course/course-catalog.integration.test.ts` | Переписан |
| `tests/bot/helpers/test-app.ts` | `courseModule` поле |
| `packages/stream/src/ui/bot/ui-spec.md` | Обновлён (S00/S00a/S02/S03/S07/S08) |
| `../../tracks/mentor_tools_20260713/architecture-evolution.md` | Обновлён (§2.10, §2.11, Релиз 2) |

---

## Архитектурные решения

1. **CourseController в course, не в stream** — следуем доменным границам. UI курса не должен жить в модуле stream.
2. **5-уровневое дерево** — единый шаблон для всех уровней (текущий — жирный+кнопки, подуровень — inline), как в «Моя учёба → Уроки».
3. **`description` в `MainMenuAction`** — единый источник для кнопки и её описания в /help. Убраны все `handleHelpDescription` и `handleHelpStart`.
4. **Кросс-контроллерная навигация** — кнопка «Найти поток» убрана (техдолг). Требуется доработка `BotUserStory.cbFor`.

---

## Отклонения от плана

- **Фаза 1:** S00a (карточка курса) удалена — избыточный экран, заменена прямым переходом на этапы.
- **Фаза 5:** Объём значительно вырос из-за рефакторинга иерархии, эмодзи, префиксов, лимитов шагов, переноса `description`.

---

## Известные ограничения

- `description` поля нет у onboarding (добавлена отдельным коммитом позже)
- Кросс-контроллерная навигация (Найти поток) — техдолг
- `courseId` в Stream — техдолг (для реального имени курса в S02)
- `ViewStreamMentorStory` — в `describe.skip`, ждёт трек `mentor_tools_20260713`

---

## Результат

**1366 pass, 4 skip, 0 fail.**
