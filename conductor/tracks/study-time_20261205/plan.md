# План: `study-time_20261205` — учёт учебного времени: занятия

[Spec](./spec.md). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), DeepSeek — [deepseek.md](../../architecture/deepseek.md), правка пакета — [platform-edit.md](../../architecture/platform-edit.md). Гейт фазы — `bun run check`, `arch:check`, `dmg:check`, `graph` без нарушений. Коммиты — только файлы трека (параллельная работа в соседнем окне).

## Модели и усилие

Общее для каждой фазы, как в `learning-dmg-ui`:

- **s0 — flash** (`migrator`): выжимка фазы файлом в `slices/` — инвентарь кода, вызовы, тесты, правила с ID.
- **Бриф — Sonnet** (`dmg-tech-lead`, читает s0); **приёмка брифа — Opus**.
- **Ревью и аудит — Opus**; правки по ревью — flash, по «нужно» аудита — Sonnet.
- **Два красных круга flash по одной причине — шаг на Sonnet**; по разным — разбор оркестратора.
- После каждого запуска flash — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии брифа; строка расхода — «Пилот ролей» `summary.md`.
- **Согласование Нурболата** — вопрос без таймаута: в терминале, если Нурболат здесь, иначе herald `ask` без `timeout_seconds`. Push пакета и всё на проде — только с его подтверждения.

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 UX и домен занятия | Стандарт — новое доменное поведение, граница доверия, формат данных дорог после миграции | Sonnet `high` | Sonnet `high` | форма агрегата — Opus; UC, Job, репозиторий — flash | Opus `high` + аудит |
| Ф2 Время шага и миграция | Стандарт (DQS) + По образцу (скрипт по `update-stream-snapshot.ts`) | Sonnet | Sonnet `high` | flash | Opus |
| Ф3 `dmg-ui`: действия уведомления | Стандарт — API пакета, граница доверия (вызов от имени получателя) | Sonnet `high` | Sonnet `high` | Opus (`dmg-ui-author`, API пакета) | Opus `high` + аудит |
| Ф4 UI `learning` и уведомления | Стандарт — состояния хаба и шага, уведомления с действиями | Sonnet `high` | Sonnet `high` | flash (`dmg-ui-author`) | Opus `high` + аудит |
| Ф5 Монитор, документы, итог, релиз | По образцу и механика | оркестратор | Sonnet | flash; итог — Opus | Opus |

Риски с запасом «два круга → Sonnet»: отказ «Выполнено без занятия» ломает тесты и e2e, где шаги завершаются без занятия (`study-outcome` 441 строка, `streams-inactivity` 334, `study-hub` 183, тест-киты `learning-world`, `u7-app.student`); перекрытие запусков минутного Job; действия уведомления в канале Telegram (callback на сообщении вне беседы экрана).

---

## Фаза 1: UX и домен занятия [checkpoint: 0520162]

- [x] Task: Базовая линия — `bun run check`, `CI=true bun test` (тесты, снимки), `bun run graph` (узлы, рёбра), версии `dmg-ui` `0.14.2` / `dmg-core` `0.11.1`; числа — в `summary.md` `cbf576d`
- [x] Task: Путь человека (`dmg-ux` Sonnet) — «Начал / Закончил», кнопки ФР-1…ФР-12, напоминания и возврат по `docs/ux.md`; результат — `slices/f1-ux.md`; приёмка — Opus, расхождения с spec — Нурболату `b48ec91`
- [x] Task: s0 (flash) — вызовы `completeStep` / `creditStep` (`StepCompletionDcs`, UC, экран, тесты), `findStudying` и репозиторий записей, места, читающие `steps[].completedAt` и `lastActivityAt`, тесты состава `StudentErrors` / `StudentEvents`, поведение `scheduled-job-runner` при перекрытии `interval` `b48ec91`
- [x] Task: Бриф Ф1 (`dmg-tech-lead` Sonnet `high`) — состав занятия, UC, ошибки, три события, Job и запрос «записи с открытым занятием», метод «восстановить занятия» для миграции; приёмка — Opus `716a4e4`
- [x] Task: **Согласование Нурболата** (одним пакетом, без таймаута): состав записи занятия (необратим после миграции), имена статусов закрытия, тексты ошибок `716a4e4`
- [x] Task: Red (`dmg-test-designer` Sonnet `high`, подставное время): таймеры 45 / 55 / 60; «Продолжаю» сбрасывает; «Вернуть» — 3 ч, только автозакрытое, без нового занятия; `completeStep` без занятия — отказ; последний шаг закрывает занятие; уход и снятие закрывают; открытое — одно; старые записи читаются (D-36); напоминание — один раз на порог; `lastActivityAt` учитывает занятие; `creditStep` занятия не требует; Job читает только открытые `cebd7a9`
- [x] Task: Реализация — форма агрегата — Opus; Def, UC, бэкенд, репозиторий, Job — flash (`dmg-domain-author`, `dmg-api-author`); константа таймера в `stream`, снимок `idleMinutes` в занятии `cebd7a9`
- [x] Task: Тесты затронутых модулей — пересмотр по TST-08: фикстуры и тест-киты начинают занятие перед `completeStep` (`student.ar`, `step-completion.dcs`, `stream.module.student`, `complete-step.uc`, `u7-app.student`, `learning-world.test-kit`, `StreamMembersDqs`); e2e — только чтобы гейт был зелёным, переписка сценариев — Ф4 `cebd7a9`
- [x] Task: Аудит (`dmg-security-auditor` Opus): UC занятия — только своя живая запись, «Вернуть» по чужому и устаревшему занятию, Job `cebd7a9`
- [x] Task: Ревью (`dmg-reviewer` Opus `high`); правки — flash `cebd7a9`
- [x] Task: Conductor - User Manual Verification 'Фаза 1: UX и домен занятия' (Protocol in workflow.md) `0520162`

**Приёмка:** базовая линия в `summary.md`; путь `dmg-ux` принят; ответы согласования — в брифе; тесты агрегата и Job по сценариям red зелёные; тест Job — загружаются только записи с открытым занятием (новый запрос, не `findStudying`); каждый вызов `completeStep` проходит проверку открытого занятия; `students.json` фикстур читается без поля `sessions`; аудит без блокеров; удаления тестов — строками TST-08; гейт зелёный. Закрывает критерии spec 1 (домен), 2, 6.

## Фаза 2: Время шага и миграция [checkpoint: b9aa5cc]

> **Выкатки из `main` нет до конца Ф4** (ревью и аудит Ф1): с Ф1 `completeStep` требует открытого занятия, а кнопки «Начать занятие» в боте до Ф4 нет — «✅ Выполнено» у всех дал бы `SESSION_REQUIRED`. Ни релиза, ни хотфикса из `main`; хотфикс — веткой от тега `v0.9.0`.

- [x] Task: Бриф Ф2 (`dmg-tech-lead` Sonnet) — формула Р-6, доля Р-8, число занятий в карточке, скрипт Р-7; приёмка — Opus. Учесть из Ф1: миграция разбирает каждую запись схемой `StudentArDef.state` до записи (`v.check` занятия — битая запись делает нечитаемым весь `students.json`), перед применением — `bun run backup`; флаг `returned` (возврат засчитывает перерыв до 4 ч — накрутка времени) — учесть в DQS или сознательно принять `97bb012`
- [x] Task: Red DQS (`dmg-test-designer` Sonnet `high`, `student-progress.dqs.test.ts`): пересечение «выдан → завершён» с занятиями; возвращённое — целиком; ночь вне занятия не засчитывается; ожидание старта потока не засчитывается; `content_sync` — не время; «восстановлено» не входит в долю незакрытых `4b10cdd`
- [x] Task: Red миграции (`dmg-test-designer` Sonnet): разрыв > 60 мин — новое занятие; начало — первое «Выполнено» минус медиана внутри занятий (нет — 10 мин); `content_sync` занятий не образует; запись с занятиями пропускается; повторный запуск — без изменений; `--dry-run` ничего не пишет `4b10cdd`
- [x] Task: Реализация (flash): `StudentProgressDqs` без `completedAt − issuedAt`; `scripts/migrate-study-sessions.ts` по образцу `update-stream-snapshot.ts` — предпросмотр → подтверждение → применение через агрегат и репозиторий модуля, не правкой JSON `4b10cdd`
- [x] Task: Данные (`dmg-data-keeper` flash): прогон на `data/fixtures` и копии формата, чтение старых записей, путь миграции, бэкап; живые данные не трогает `4b10cdd`
- [x] Task: Ревью (`dmg-reviewer` Opus); правки — flash `4b10cdd`
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Время шага и миграция' (Protocol in workflow.md) `b9aa5cc`

**Приёмка:** тесты DQS и миграции зелёные; `grep -n "completedAt - \|completedAt −" platform/domain/src/stream/student-progress.dqs.ts` пуст; `--dry-run` на копии фикстур (в фикстурах нет `NUR_UUID`) печатает число записей и занятий, `git status data/` чист; отчёт `dmg-data-keeper` — в `slices/`; гейт зелёный. Закрывает критерии 3, 5 (без прода).

## Фаза 3: `dmg-ui` — действия уведомления [checkpoint: 60ef19a]

Репо `~/dev/tools/dmg/dmg-ui`, порядок — [platform-edit.md](../../architecture/platform-edit.md); вход пакета — его `llms.txt`.

- [x] Task: s0 (flash) — `NotificationDef` и `NotificationCode`, доставка уведомления в канале Telegram (сообщение, кнопки ссылок, callback), вызов UC из действия экрана (Caller, перепроверка D-UI-29, `catches`), граф уведомлений (`ui-nodes`, `ui-edges`), правила формы, пример `task-assigned` `945a86e`
- [x] Task: Бриф Ф3 (`dmg-tech-lead` Sonnet `high`) — форма действия уведомления (UC, вход из `data`/`payload`, ответ — текст или экран, отказ по `catches`), каналонезависимое ядро (порты D-UI-56/143; в черновике плана ошибочно D-UI-100 — s0 § 11), Telegram, граф, правило формы; черновик решения `D-UI-<n>` (номер — по `numbering.md`); приёмка — Opus `8eb59f8`
- [x] Task: **Согласование Нурболата**: решение пакета `D-UI-<n>` — текст до коммита — herald `q_cveh1axol1` (2026-12-05): D-UI-147 согласовано как есть; после нажатия — тост, сообщение не меняется (A)
- [x] Task: Red (`dmg-test-designer` Sonnet `high`, в репо пакета): действие уведомления вызывает UC от имени получателя; чужой получатель и устаревший вызов — отказ с текстом; кнопки на сообщении; рёбра графа; правило формы ловит действие без `uc`; пример и снимок `dmg-ui` `485097a`
- [x] Task: Реализация (`dmg-ui-author` Opus): ядро, канал Telegram, граф, правило, пример в `packages/example`, гайд `story-screen-notification.md`, `decisions.md`; `bun run check` и `bun run smoke` пакета зелёные; коммит в репо пакета `dmg-ui` `485097a` (ветка `feat/notification-actions`)
- [x] Task: Аудит (`dmg-security-auditor` Opus): вызов UC из callback уведомления — подмена получателя, повтор нажатия, старое сообщение `dmg-ui` `9e2ee08`
- [x] Task: Ревью (`dmg-reviewer` Opus `high`); правки — Sonnet; `documentarian` (flash, сверка Opus) — документы пакета против кода `dmg-ui` `9e2ee08`, `3215702`
- [x] Task: Версия `0.15.0` (`package.json`, константы `*_VERSION`, абзац README «Что сломано») → слияние `feat/notification-actions` в `main` после согласования D-UI-147 → тег → push `main` и тега — **с подтверждения Нурболата**; в u7-school — `#v0.15.0` во всех `package.json` пакета, `bun install`, `dmg:sync`, `agents:sync`, гейт; коммит с тегом и SHA пакета `dmg-ui` `81c7b9e` (`v0.15.0`), `a78e42f`
- [x] Task: Conductor - User Manual Verification 'Фаза 3: dmg-ui — действия уведомления' (Protocol in workflow.md) `60ef19a`

**Приёмка:** решение `D-UI-<n>` согласовано и записано; тесты пакета (ядро, Telegram, граф, правило) зелёные, `smoke` зелёный; пример с действием уведомления — в `packages/example`; аудит без блокеров; u7-school на `v0.15.0`, `dmg:check` и гейт зелёные. Закрывает критерий 8.

## Фаза 4: UI `learning` и уведомления [checkpoint: e7c3e49]

- [x] Task: s0 (flash) — экраны и коды `study-hub`, `program-step`, `step-done`, `study-progress`, виды `frontend/learning/chat`, `study-stalled.notification.ts` (образец), меню команд `bot-command-menu.ts` и путь команды до моста `learning`, e2e `study-outcome`, `streams-inactivity`, `study-hub`, `learning-step` `09c1d1f`
- [x] Task: Бриф Ф4 (`dmg-tech-lead` Sonnet `high`) — состояния хаба и шага именованными примерами, правило выбора в `description` (Р-15 `learning-dmg-ui`), три уведомления с действиями, итог занятия, «Мой прогресс», `/study`; приёмка — Opus. Учесть из Ф2: после миграции последнее закрытое занятие живой записи — `reconstructed`, `view().session.last` отдаст его итог в хаб — показывать ли восстановленное как «последнее занятие» (ревью Ф2); «занятий N» в «Моём прогрессе» включает восстановленные, доля — без них (Р-8) Учесть из Ф3 (приёмка брифа, п. 3): вход действия уведомления — из payload, UC ищет запись по `studentId` — кнопка напоминания прошлого занятия подействует на новое; payload несёт `startedAt` и UC сверяет — или принять. Из аудита Ф3 («нужно»): вход действия уведомления для UC недоверен (маршрут сессии открыт и странице) — каждый UC действий занятия берёт студента из вызывающего или сверяет `studentId` с ним; тест «чужой `studentId` во входе → отказ». `9471a07`
- [x] Task: Red (`dmg-test-designer` Sonnet `high`): хаб — нет занятия / идёт / автозакрыто с окном возврата; шаг — в занятии / без занятия / не текущий; «шаг завершён» — урок, проект; итог занятия; «Мой прогресс» — число занятий и доля незакрытых; уведомления — напоминание 15 и 5, закрытие с «Вернуть»; устаревшая кнопка — понятный отказ; `/study` в меню и открывает хаб `a480e6b`
- [x] Task: Реализация (`dmg-ui-author` flash): экраны и коды, действия занятия, три `NotificationDef` с действиями, итог, «Мой прогресс», `/study`; снимки; `visible: true` у четырёх UC занятия (в Ф1 — `false`, UI-11); уведомления занятия — в UI-модуле `learning` (бриф Ф4, решение 3); окно возврата с учётом «сейчас» — домен и UC чтения (бриф Ф4, «Приёмка» п. 1) `a480e6b`
- [x] Task: e2e (Sonnet): переписка сценариев на занятия — `study-outcome`, `streams-inactivity`, `study-hub`, `learning-step`; удалить мост `beginSession` (Ф1); тесты удалённых кнопок — по TST-08 `a480e6b`
- [x] Task: Аудит (`dmg-security-auditor` Opus): кнопки уведомлений — чужое и устаревшее занятие; ревью (`dmg-reviewer` Opus `high`); правки — flash `fee988885`
- [x] Task: Conductor - User Manual Verification 'Фаза 4: UI learning и уведомления' (Protocol in workflow.md) `e7c3e49`

**Приёмка:** каждое состояние ФР-1…ФР-7 — пример со снимком и тестом загрузки; тест: на текущем шаге без занятия нет «✅ Выполнено», есть «▶️ Начать занятие»; на шаге нет «◀️ Пред. шаг» и «📖 К уроку», на «шаг завершён» нет «📖 К программе»; «Продолжаю» и «Вернуть» из уведомления — одно нажатие (e2e); тест меню команд содержит `study`; аудит без блокеров; гейт зелёный. Закрывает критерии 1 (экран), 4.

## Фаза 5: Монитор, документы, итог, релиз

- [x] Task: Постановка среза (оркестратор, По образцу) — строка «занятий N, не закрыто X%» в карточке монитора; бриф — `slices/f5.md`
- [x] Task: Red (`dmg-test-designer` Sonnet): `monitor.test.ts` — строка по данным DQS `61aa25d`
- [x] Task: Реализация (flash): точечно `runners/u7-bot/src/controllers/mentor/stories/monitor.ts`; `shared/student-rows.ts` не менялся — список студентов вне ФР-19 (бриф Ф5) `61aa25d`
- [~] Task: C-DEBT-64 (herald `q_vz35n3u41l`, по таймауту — A; место — `dmg-core/app`, herald `q_umo8b8aomn`, по таймауту — A): JSON-репозитории пишут через временный файл и `rename` в одном месте, тест на прерванную запись и чтение во время записи; red — Sonnet, реализация — flash; долг снять
    - Состояние (2026-12-05): шаг 2a сделан — `dmg-core` `996732d` (`JsonFile`, решение пакета об атомарной записи), `v0.12.0` `b3963a3` с тегом локально; ждёт push (herald `q_cth2q08zex`, без таймаута); шаг 2b (подъём в u7-school, 17 репозиториев на `JsonFile`, снятие долга) — после push
- [x] Task: Документы (`documentarian` flash, сверка Opus): `platform/domain/docs/stream.md` (занятие, время шага), `deferred-features.md` § 1, `docs/backup.md`, `conductor/release-check.md` (шаг миграции), `docs/ux.md` (если `dmg-ux` дал правила), долг «метод восстановления занятий — удалить после выкатки» в `conductor/debt/`; заготовку `study-time.md` удалить, ссылки снять; `docs/ux.md` не менялся — общее правило уже в § 4 (D-UI-147); долг — C-DEBT-71 `af28d31`
- [x] Task: Ревью (`dmg-reviewer` Opus); правки — flash `5b20cac`, `dmg-core` `996732d`
- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии (категории красных), `check`, `arch:check`, `dmg:check`, `graph` — 6280/0, граф 506/836 (`summary.md`); повтор после шага 2b C-DEBT-64
- [x] Task: `summary.md` (Opus) — «было → стало», TST-08, расход моделей, решения без ответа, чек-лист ручной проверки на тестовом мире `2836803`
- [ ] Task: Релиз с выкаткой и миграцией по [workflow-release.md](../../workflow-release.md) — каждое действие на проде с подтверждения Нурболата: остановка бота, `bun run backup`, миграция `--dry-run` (расклад: записи, занятия), применение, повторный `--dry-run` без изменений, запуск бота, проверка Job в логе
- [ ] Task: Conductor - User Manual Verification 'Фаза 5: Монитор, документы, итог, релиз' (Protocol in workflow.md)

**Приёмка:** `monitor.test.ts` зелёный; документы ФР-20 обновлены, `docs --check` чист; финальный гейт зелёный, падение числа тестов объяснено строками TST-08; на проде миграция применена, повторный прогон ничего не меняет, бот работает, минутный Job виден в логе. Закрывает критерии 5 (прод), 7, 9.
