# Итоги трека: student-status (2026-09-16)

## Что сделано

Единый API чтения исходов студента в зоне `stream` (ФР-1): клиенты больше не
разбирают `status` / `abandonDetails` / шаги сами — спрашивают агрегат.
Схема хранения не менялась.

### Реализация

1. **Факты — агрегат `StudentAr`** (`packages/stream/src/domain/student/a-root.ts`):
   - `outcomeCategory()` — категория исхода (`COMPLETED` / `ABANDONED` / `IN_PROGRESS`);
   - `outcomeSigns()` — признаки (`PASSED`, `NOT_PASSED`, `NEVER_STARTED`,
     `LEFT_VOLUNTARILY`, `REMOVED_BY_MENTOR`); легаси `abandoned` без
     `abandonDetails` — без признаков причины;
   - `neverStarted()` — выводимый признак «не начал» (нет завершённых шагов
     у выбывшего), независим от причины ухода.
   Enum'ы и picklist-схемы — в `domain/status.ts`, рядом со `StudentStatus`.
   Решение владельца: только методы агрегата, свободных функций нет.

2. **Строки — литералы в клиентах** (решение владельца v3.3, без словаря):
   приватные `#statusLabel(ar)` в `view-stream.story.ts` и `monitor.ts`,
   кнопки и confirm-подписи — литералами. Унификация — канонический список
   терминов в spec.md ФР-2: «окончил», «окончил, не прошёл», «забросил»,
   «не начал», «покинул сам», «снят ментором», «учится». Иконки/эмодзи —
   оформление клиентов (`#statusIcon`). Составные лейблы — по потребности.

3. **Миграция клиентов** (аудит — `findings.md`): `view-stream.story.ts`,
   `monitor.ts`, `view-stream-mentor.ts`, `hub.ts`, `step-view.ts`,
   `group-handler.ts`. Осознанно не мигрированы: `isActive`-семантика
   («сейчас на шаге»), map статусов потоков, домен анкет (см. findings.md).

### Побочный эффект

`new StudentAr()` валидирует схему — тестовые моки бота приведены к валидному
`Student` (uuid v4, даты до минут, `issuedAt` у шагов). Невалидные моки
больше не проходят незаметно.

### Известное на будущее (не в скоупе трека)

`CompleteStreamUc` проверяет только `status === 'active'` — `enrolled`-
студент проскакивает проверку при закрытии потока. Решение — проверка
`outcomeCategory() === IN_PROGRESS` в UC; кандидат в следующий трек.

## Прогон

- `packages/stream`: 278 тестов, biome и `tsc --noEmit` чисто.
- `apps/u7-bot`: 695 тестов (включая e2e), biome и `tsc --noEmit` чисто.
