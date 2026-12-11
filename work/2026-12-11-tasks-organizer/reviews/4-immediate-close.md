# Ревью Ф4: ушедший и зачисленный — сразу

> Шаг 1 «Ревью» приёмки (`docs/product/processes/shared/acceptance.md`). Проверено: `git show 6e9413cba`, одна комната — домен и прикладной слой `stream`, описание сигнала в канале. Слои: домен, прикладной слой; канал — только `description`. Сверял с брифом [../briefs/4-immediate-close.md](../briefs/4-immediate-close.md). Режим — новое поведение; раздел 6 брифа — сохраняемое.

## Что проверено

- **Бриф, раздел 5. Всё заказанное есть, сверх заказанного ничего:**
  - событие `outsiderLeft { participantId, userId }`, `label` и `description` дословно, JSDoc набора дополнен;
  - `noteLeft`: `isOutsider()` считается **до** снятия входа (`group-participant.ar.ts:305`), событие — только у того, о ком не решали; у исключённого и оставленного событий нет; сигнатура и ответы прежние;
  - `AcceptOutsiderLeaveUcDef.emits = [outsiderLeft]`, описание и JSDoc без «событий нет», реализация UC не менялась;
  - `CancelOutsiderTasksErDef` в папке агрегата (MAN-10), `on` — три события, `touches: []`, `calls: [CloseTasksUcDef]`, `emits: []`; в `StreamModuleDef.reactions` и в карте `createStreamModule` — после `closeOutsiderTasks`; экспорт в `contract.ts` рядом с соседями;
  - `CancelOutsiderTasksEr`: один вызов `closeTasks`, `outcome: 'cancelled'`, ветвления по событию нет, ответ `res.ok ? ok() : res`, JSDoc объясняет ключ и отказ от проверки оснований;
  - канал: в `open-school-student-group.community.ts` изменён только `description` сигнала `studentOutsiderLeft`.
- **Ключ дела совпадает с ключом открытия.** `OpenOutsiderTasksEr` открывает дело с `key: participantId` — это `uuid` агрегата. Агрегат создаётся только с `uuid: GroupParticipantId.of(schoolId, userId)` (`accept-group-join.uc.ts:87`, `request-group-join.uc.ts:85`). Реакция выводит ключ так же: `GroupParticipantId.of(this.resolve.schoolId, userId)`. У `outsiderLeft` в payload есть и `participantId`, но одна формула на три события держит API-01. L-3 ловит неверный вывод: фикстурный `PARTICIPANT` равен `GroupParticipantId.of(SCHOOL, USER)`.
- **Повторный вход не сломан.** Вышел → `outsiderLeft` → задачи `cancelled`. Вошёл снова без основания → `outsider` пуст, `isOutsider()` ложно → `noteJoined` пишет вход и публикует `outsiderJoined`. `OpenTasksUc` ищет только открытые задачи (`findOpenByKey` → `isOpen()`, `task.json-repo.ts:32-36`), закрытая `cancelled` не мешает: `TaskOpeningDcs` создаёт новые задачи с тем же ключом. Сверка видит ту же картину (ключ — участник, ревью Ф3).
- **Зачисление.** `StudentAr.enroll` → `enrolled`, `approve` → `requestApproved`; в одной UoW вместе они не публикуются. Человек без дела → `closeTasks` ничего не находит и не пишет (`close-tasks.uc.ts`). Запись участника при зачислении не меняется — как велит раздел 12.
- **Правила.** DOM-02, DOM-14, MAN-01, MAN-04, MAN-05, MAN-06 (у `outsiderLeft` есть подписчик), MAN-10, MAN-13, API-01, API-02, API-04, API-05, ERR-01, TST-01, TST-04 — нарушений нет.
- **Тесты — польза на тест.** L-1 — новый переход Ar с событием (TST-01). L-2 — правка существующего случая, а не новый тест. L-3 — `it.each` по трём событиям: проверяет и подписку по смыслу, и вывод ключа. L-4 — отказ и лог. Сохраняемое (выход исключённого и оставленного без события, «входа не было») держат прежние тесты Ar. Тестов сборки и e2e нет — по разделу 7 брифа, согласен. Повторов между уровнями нет.
- **`docs/state`.** `bun run docs:gen --check` — расхождений нет (290 файлов): страницы сгенерированы, руками не правлены. Своей страницы у ER нет: реакции генератор пишет в `index.md` модуля. Бриф (5.4) ждал отдельную `cancelOutsiderTasks.md` — это неточность брифа, не кода.
- **Прогоны** (рабочая копия чистая, `HEAD` = `1120dfb61`):
  - `bun test backend/stream/src/group-participant platform/domain/src/stream/group-participant` — 160 тестов, зелёные;
  - `bunx biome check` по изменённым файлам — одно предупреждение (находка 1).

## Находки

### Блокирует

Нет.

### Исправить в фазе

Нет.

### Можно позже

1. **`backend/stream/src/group-participant/er/cancel-outsider-tasks.er.test.ts:10`.** Импорт `type EnvelopeOf` не используется: biome даёт `noUnusedImports` (предупреждение, `lint` не валит). Остался после копирования образца: там конверты типизированы, здесь нет. Правка — убрать `type EnvelopeOf` из импорта. → developer, по пути.
2. **Гонка открытия и снятия дела — нет в рисках брифа (раздел 11).** `InProcEventBus` доставляет события, не дожидаясь обработчиков (`node_modules/dmg-core/src/app/events/in-proc-event-bus.ts:12-14`). Реакции `openOutsiderTasks` (на `outsiderJoined`) и `cancelOutsiderTasks` (на `outsiderLeft` / `enrolled`) из двух соседних UoW идут параллельно. Если `closeTasks` прочитает задачи раньше, чем `openTasks` их запишет, закрывать будет нечего, и открытое дело повиснет до сверки. Сверка его закроет: основание `studying` есть, или участник уже не кандидат. Окно — время одной реакции (миллисекунды), а между входом и зачислением или выходом проходят секунды действий человека. Хуже, чем до Ф4, не станет. Правка кода не нужна. → tech-lead: строка в таблицу рисков брифа или в «Цену» D-OS-19 («пропущенное дело чинит сверка» её уже покрывает), чтобы следующая реакция «закрыть сразу» не открыла этот вопрос заново.
3. **`platform/domain/src/stream/group-participant/uc/accept-outsider-leave.uc.ts:7-10` и `backend/stream/src/group-participant/uc/accept-outsider-leave.uc.ts:19-21`.** JSDoc после правки не переформатирован: строки длиннее соседних. В Def осталась фраза «„Участников без основания“ список просто короче» — она была продолжением «событий нет» и без него читается обрывком. Правка — переписать абзац, например: «…о ком не решали — событие `outsiderLeft`: дело о нём закрывается, список „Участников без основания“ короче». → developer, по пути.
4. **`envelope()` в тестах ER участника — третья копия** (`open-outsider-tasks.er.test.ts`, `close-outsider-tasks.er.test.ts`, `cancel-outsider-tasks.er.test.ts`). Копия по образцу, как велел бриф, но ещё одна реакция даст четвёртую. Правка — перенести помощник в `group-participant-uc.fixture.ts`. → developer, при следующей реакции участника.

## Вердикт

**Принять.** Критерии К-3 «вышел сам» и «зачислен на поток» закреплены L-1…L-3, отказ — L-4. Сохраняемое поведение не тронуто, ключ совпадает с ключом открытия, повторный вход открывает дело заново. Находки 1 и 3 можно закрыть одной правкой по пути, находка 2 — запись tech-lead'а без кода.
