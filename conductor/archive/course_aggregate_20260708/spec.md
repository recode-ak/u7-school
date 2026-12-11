# Спецификация трека: Курс (последовательность модулей)

> **Контекст эволюции:** `../../tracks/mentor_tools_20260713/architecture-evolution.md` (§2.1, §2.9, §3, §5). Прочитать перед началом.
> **Зависимости:** трек `author_role_20260708` (gates создания курса → AUTHOR).

## Обзор
Ввести агрегат `Course`, объединяющий модули в упорядоченную последовательность с этапами (phases) и направлениями (`tech`/`business`). Курс — основа для gating'а модулей (трек 3) и для «индекса A» в ContentPath (трек 2). Поток (Stream) остаётся привязанным к одному модулю.

**Роли:** AUTHOR (создание курса), AUTHOR/ADMIN (редактирование), ALL (просмотр).

## Функциональные требования

### F1. Агрегат Course
- `CourseAr` (домен `course`): `uuid`, `title`, `description`, `authorId`, `phases: { id, title, track?: string, moduleIds: string[] }[]`, `status`, `createdAt`.
- Методы: `create`, `addModuleToPhase(phaseId, moduleId)`, `publish`.
- `CourseSchema` (valibot), `CourseRepo` (интерфейс), `CoursePolicy` (canCreate → AUTHOR; canEdit → ADMIN или author; canRead — все).

### F2. Связь Module ↔ Course
- `Module` получает опциональные `courseId?`, `phaseId?` ИЛИ хранится только в `Course.phases[].moduleIds` (решить в реализации; предпочесть хранение в Course, чтобы Module не менять). Добавлено: храним в курсах, один модуль может быть частью разных курсов. Модуль самодостаточен.
- Программа курса = агрегация `ContentSnapshot` всех модулей курса по порядку phases.

### F3. UC (API)
- `create-course` (AUTHOR): title, description. ADMIN не может создавать (только редактировать).
- `add-module-to-course` (AUTHOR или ADMIN): courseId, phaseId, moduleId.
- `add-phase-to-course` (AUTHOR или ADMIN): courseId, title, track.
- `list-courses` (all): опубликованные курсы.
- `get-course` (all): курс + программа (агрегация snapshot'ов).

### F4. Инфра
- `CourseJsonRepo` (json), файл `data/courses/courses.json`.
- `CourseInProcFacade` — расширить существующий фасад курса методом `getCourseProgram(courseId)`.

### F5. CLI
- Управление курсами через `scripts/call-uc.ts` (создание, добавление модулей) — для seed'а прод-данных (Синтаксис + Алгоритмика в один курс).

## Критерии приёмки
- [ ] Можно создать курс, добавить phases (Этап 1: Основы JS, track=tech), добавить модули (Синтаксис, Алгоритмика) по порядку.
- [ ] `get-course` возвращает программу: phases → modules → projects → lessons → stepIds.
- [ ] Существующие модули и потоки работают без изменений (обратная совместимость).
- [ ] Покрытие >80%, TDD.

## За рамками
- Gating зачисления (трек 3).
- UI каталога курсов (трек 5).
- ContentPath VO (трек 2).
- Миграция прод-данных (seed курсов) — отдельная задача после реализации UC, на месте.
