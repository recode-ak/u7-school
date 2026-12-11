# Итоговый отчёт трека: Жизненный цикл студента

**Track ID:** `student_lifecycle_20260708`
**Цель:** Внедрить богатый жизненный цикл студента с явными статусами (`enrolled → active → abandoned|advanced|not_advanced`), заменить `expel`/`dropped` на унифицированный `abandoned`, добавить TgFacade для сообщений, confirm-хелпер для UI, и автоматическое заполнение `User.nick` из Telegram username.

## Выполненные задачи

### Фаза 1: Домен — статусы и StudentAr
- `StudentSchema`: 5 статусов (`enrolled`, `active`, `abandoned`, `advanced`, `not_advanced`), + `abandonDetails`/`completionDetails`
- `StudentAr`: методы `activate()`, `drop()`, `markAbandoned(cause)`, `advance()`, `markNotAdvanced()`, `setNextPreference(pref)`
- Шаг `completed` в `StepRecord` остался без изменений (статус шага, не студента)

### Фаза 2: TgFacade
- Интерфейс `TgFacade` в `packages/stream/src/domain/tg-facade.ts` (порт)
- Реализация `TelegramTgFacade` в `apps/u7-bot/src/infra/telegram-tg-facade.ts` (Grammy)
- Wiring в `api-app.ts`, `main.ts`, `test-app.ts`, `call-uc.ts`

### Фаза 3: UC жизненного цикла
- Новые UC: `DropStudentUc`, `MarkAbandonedUc`, `CompleteStudentUc`, `SetNextPreferenceUc`
- Модифицированы: `ActivateStreamUc` (enrolled→active), `EnrollStudentUc` (→enrolled + +STUDENT)
- `CompleteStreamUc`: больше не батчевый — только `stream.complete()` + проверка отсутствия active студентов
- `CompleteStudentUc`: меняет статус, снимает STUDENT, отправляет TgFacade для advanced/not_advanced
- `ListStreamStudentsUc`: опциональный фильтр `status`
- Старый `ExpelStudentUc` удалён (заменён на `MarkAbandonedUc`)

### Фаза 4: User.nick
- `RegisterGuestCmdSchema`: опциональное поле `nick`
- `UserAr.register()`: сохраняет nick из команды
- `resolveUser()` в `apps/u7-bot/src/handlers/router.ts`: заполняет nick из `ctx.from.username`
- `SetNickUc`, `SetNickCmd`, `setNick()`, `isNickTaken()`, `NickTakenUcError` — полностью удалены (−220 строк)
- Nick иммутабелен после регистрации, заполняется только из Telegram

### Фаза 5: Confirm-хелпер + рефакторинг сториз
- `BotUserStory.confirm(action, targetId, text, opts?)` — генерирует клавиатуру [Да | Отмена] с convention `action` → `action-confirm`
- MonitorStory: `expel` → `mark-abandoned` (через confirm-хелпер)
- MonitorStory: `complete-student` с выбором исхода (advanced/not_advanced/abandoned)
- `statusLabels`: обновлены на новые статусы

### Фаза 6: Миграция и тесты
- Скрипт `scripts/migrate-student-statuses.ts`: `dropped`/`expelled` → `abandoned` + `abandonDetails`
- Удалены: `ExpelStudentUc`, `ExpelStudentCmd`, `expel.integration.test.ts`
- Добавлены интеграционные тесты: `mark-abandoned`, `drop-student`, `complete-student`, `set-next-preference`
- `StreamDs.completeStep`: больше не меняет статус студента (это делает ментор через UC)
- `GetStudentByUserUc`: ищет и `enrolled` тоже
- `UserAr.removeRole`: fallback GUEST при 0 ролей
- `UserPolicy`: MENTOR может добавлять/удалять STUDENT роль
- Обновлены `architecture-evolution.md` и `ui-spec.md`

## Изменённые/созданные файлы
- `packages/stream/src/domain/status.ts` — `StudentStatus` enum + schema
- `packages/stream/src/domain/student/entity.ts` — `AbandonDetails`, `CompletionDetails`
- `packages/stream/src/domain/student/a-root.ts` — 6 новых методов
- `packages/stream/src/domain/tg-facade.ts` — интерфейс
- `packages/stream/src/domain/stream-ds.ts` — убран вызов `student.complete()`
- `packages/stream/src/api/student/` — 4 новых UC, 1 удалён
- `packages/stream/src/api/student/*.test.ts` — тесты
- `packages/stream/src/ui/bot/stories/monitor.story.ts` — полная переработка
- `packages/core/src/ui/bot/bot-user-story.ts` — confirm-хелпер
- `packages/user/src/domain/user/a-root.ts` — fallback GUEST в removeRole
- `packages/user/src/domain/user/policy.ts` — MENTOR может add/remove STUDENT
- `apps/u7-bot/src/infra/telegram-tg-facade.ts` — реализация TgFacade
- `apps/u7-bot/src/handlers/router.ts` — nick из ctx.from.username
- `scripts/migrate-student-statuses.ts` — скрипт миграции
- `tests/bot/integration/stream/` — 4 новых интеграционных теста
- `../../tracks/mentor_tools_20260713/architecture-evolution.md` — отметка о завершении
- `packages/stream/src/ui/bot/ui-spec.md` — обновлён

## Архитектурные решения
1. **5 статусов вместо 4:** `enrolled` — промежуточный статус до активации потока ментором. Раньше студент сразу становился `active`.
2. **`abandoned` схлопывает `dropped` + `expelled`:** поле `abandonDetails` различает причину (who + cause).
3. **Поток не завершить пока есть active студенты:** ментор должен явно указать исход для каждого студента через `CompleteStudentUc`.
4. **Nick = Telegram username, иммутабелен:** никакого self-service изменения. Меньше кода, меньше багов.
5. **TgFacade как порт в core:** следует DDD — домен не знает о Grammy, только интерфейс.

## Отклонения от первоначального плана
- `User.nick` не имеет проверки уникальности (ник — это Telegram username, уникальный по определению)
- `SetNickUc` полностью удалён вместо рефакторинга

## Тесты
- **1177 тестов, 0 ошибок**
- Линтер (biome) чист
- Покрыты unit-тестами: StudentAr, все UC, UserPolicy, confirm-хелпер
- Интеграционные тесты: mark-abandoned, drop-student, complete-student, set-next-preference, monitor
- E2E: onboarding с nick, user-flows
