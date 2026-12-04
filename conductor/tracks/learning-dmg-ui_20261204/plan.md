# План: `learning-dmg-ui_20261204` — «Моя учёба» на `dmg-ui` и завершение модуля

[Spec](./spec.md). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), DeepSeek — [deepseek.md](../../architecture/deepseek.md). Гейт фазы — `bun run check`, `arch:check`, `dmg:check`, `graph` без нарушений. Коммиты — только файлы трека (параллельная работа в соседнем окне).

## Модели и усилие

По Р-3 spec: исполнение — DeepSeek flash (`scripts/pi-role.ts <роль>`), контроль — Opus. Общее для каждой фазы:

- **s0 — flash** (`migrator`): выжимка фазы файлом в `slices/` — инвентарь кода, сценарии старых сторис, правила с ID, Def, импортёры.
- **Бриф — Sonnet** (`dmg-tech-lead`, читает s0); **приёмка брифа — Opus**.
- **Ревью и аудит — Opus**; правки по ревью — flash, по «нужно» аудита — Sonnet.
- **Два красных круга flash по одной причине — шаг на Sonnet**; по разным — разбор оркестратора.
- После каждого запуска flash — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии брифа; строка расхода — «Пилот ролей» `summary.md`.
- **Согласование Нурболата** (Р-8, Р-6, Р-14): вопрос без таймаута — в терминале, если Нурболат здесь, иначе herald `ask` без `timeout_seconds`; реализация домена — только после ответа.

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 Основа и перенос программы | Прототип-исполнение — перенос четырёх экранов, `shared/` и моста целиком задан spec, автор шёл бы больше круга | Sonnet | Sonnet (мост, перенос) | прототип — Sonnet на клоне; прод-код из патча — flash | Opus |
| Ф2 Домен завершения и записей | Стандарт — новое доменное поведение, граница доверия | Sonnet `high` | Sonnet `high` | форма Д-2, Д-3 — Opus; остальное — flash | Opus `high` + аудит |
| Ф3 Прохождение шага | Стандарт — новое видимое поведение | Sonnet | Sonnet `high` | flash (`dmg-ui-author`) | Opus |
| Ф4 Хаб и записи | Стандарт — состояния и правило выбора (Р-15) | Sonnet `high` | Sonnet `high` | flash (`dmg-ui-author`) | Opus |
| Ф5 Прогресс и соседи | По образцу — S06 как есть, правка «Вы записаны» | оркестратор | Sonnet | flash | Opus |
| Ф6 Уведомления и исходы ментора | Стандарт — события, получатели, желание из экрана | Sonnet | Sonnet `high` | flash | Opus `high` + аудит |
| Ф7 Мост, удаление, пакет, итог | Стандарт (мост) + механика (удаление, документы) | Sonnet `high` | Sonnet (мост) | flash (`migrator`, `dmg-ui-author`, `dmg-data-keeper`, `documentarian`); итог — Opus | Opus |

Риски с запасом «два круга → Sonnet»: третий исход (~25 файлов перечисляют `not_advanced`, `StudentFate`, допуск D-65, `group-bases`), желание из реакции, перенос экранов между модулями (UI-35), хаб из пяти состояний, переписка `learning.e2e` (725 строк).

---

## Фаза 1: Основа и перенос программы в `learning`

- [x] Task: Базовая линия — `bun run check`, `CI=true bun test` (тесты, снимки), `bun run graph` (узлы, рёбра), версии `dmg-ui` `0.13.0` / `dmg-core` `0.11.1`; числа — в `summary.md` `736bb3e`
- [x] Task: Выжимка трека (s0, flash) — инвентарь `controllers/learning/`, импортёры вне папки (расхождение 9 черновика), экраны программы `streams` и их потребители (мост, `shared/`), таблица TST-08 по тестам `learning` — в `slices/` `89a271c`
- [x] Task: Бриф Ф1 (`dmg-tech-lead` Sonnet) — перенос, UI-35, мост, читаемость графа (Р-14); приёмка — Opus `194b9c4`
- [x] Task: Прототип переноса (`dmg-tech-lead` Sonnet, клон в scratchpad) до зелёного `check`, патч — UI-37 красный → минимальный `myStudy` (вариант A), граф 447/714, 5589 pass
- [x] Task: Red (`dmg-test-designer` Sonnet, патч не читает): экраны программы в `learning` по трём аудиториям, «студент не видит тело недоступного шага», вход `viewProgram` с карточки потока, старые коды программы → экраны `learning`
- [x] Task: Код из патча (flash): каркас `gen` модуля `learning` (`platform/ui/src/learning`, `frontend/learning/{logic,chat}`), сторис `viewProgram`, четыре экрана с `ProgramTree`/`ProgramSource`/`StepBody`, тестами и снимками; карточка `streams` — `leads` на `viewProgram`; мост (`stream-bridge-controller.ts`, коды); набор и сборки — руками
- [x] Task: Ревью (`dmg-reviewer` Opus) с проверкой читаемости графа (Р-14); правки — flash `220c9fe`
- [x] Task: Conductor - User Manual Verification 'Фаза 1: Основа и перенос программы' (checkpoint по Автопилоту) (Protocol in workflow.md)

**Приёмка:** базовая линия в `summary.md`; в `platform/ui/src/streams/view-stream/` нет экранов программы; `grep -rn "StreamProgramScreenDef\|ProgramTree\|ProgramSource" frontend/streams platform/ui/src/streams` пуст; тестов и снимков не меньше базы; снимки трёх аудиторий зелёные в `learning`; тест моста «старый код программы → экран `learning`»; граф показывает `viewProgram` и вход из `viewStream`, без нарушений; гейт зелёный. Закрывает критерии spec 1 (программа), часть 7, 9.

## Фаза 2: Домен завершения и записей

- [x] Task: s0 (flash) — агрегат студента `9993f3dc2`, `StepCompletionDcs`, `completeStream`, `wish` (`createModuleWish`, `getModuleEnrollment` для первого модуля), `StudentFate`, `group-bases`, все места `not_advanced`
- [x] Task: Бриф Ф2 (`dmg-tech-lead` Sonnet `high`) — `slices/f2.md` — формы Д-1…Д-5, UC записей, правило `completeStep`; приёмка — Opus
- [x] Task: **Согласование Нурболата** (одним пакетом, без таймаута): Д-1 событие «программа пройдена»; Д-2 имя нового исхода и подписи, `isPassed`/`choosePreference`/допуск по трём исходам; Д-3 реакция `wish` на `nextPreferenceChosen` (D-41), первый модуль, отмена прежнего желания; Д-4/Д-5 одно уведомление при итоге, смена исхода без повтора; UC записей пользователя; `completeStep` — только текущий шаг живой записи
- [x] Task: Red (`dmg-test-designer` Sonnet `high`): три исхода × `isPassed`/`choosePreference`/допуск; последний шаг → событие один раз; `completeStep` на неживой записи и не текущем шаге — отказ; реакция «дальше/повторить → желание без анкеты», смена выбора, первый модуль; UC записей — порядок и чужой `userId`
- [x] Task: Реализация — форма Д-2, Д-3 — Opus; события, UC, ER, бэкенд — flash (`dmg-domain-author`, `dmg-api-author`); тест-киты `student-dmg`, `student-fate`, тесты `peer-review`
- [x] Task: Данные (`dmg-data-keeper` flash, по фикстурам): чтение старых `not_advanced` без миграции; нужна запись — стоп, расклад, `bun run backup`, согласие
- [x] Task: Аудит (`dmg-security-auditor` Opus): `completeStep`, UC записей, желание из реакции, `getStudentByUser` `allowAll`
- [x] Task: Ревью (`dmg-reviewer` Opus `high`); правки — flash
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Домен завершения и записей' (Protocol in workflow.md)

**Приёмка:** ответы согласования — в брифе; тесты агрегата по таблице исходов зелёные; событие «программа пройдена» — один раз; `completeStep` отказывает вне текущего шага живой записи; ER создаёт желание без анкеты, повтор — одно желание; `grep -rn "'not_advanced'"` вне домена и тестов — только места из брифа; миграции нет (или бэкап и согласие); аудит без блокеров; гейт зелёный. Закрывает критерий 6 (домен), часть 10, НФТ аудита.

## Фаза 3: Прохождение шага

- [x] Task: s0 (flash) — `step-view.ts`, `nav-tree.ts`, `student-nav-resolver.ts`, `StepCompletionDcs`
- [x] Task: Бриф Ф3 (`dmg-tech-lead` Sonnet); приёмка — Opus (В-1 вариант A — решено)
- [ ] Task: Red (`dmg-test-designer` Sonnet `high`): «Выполнено» → следующий шаг или `stepDone` (урок, проект, программа); статус в шапке, полоса урока; «▶️ К текущему шагу» вне текущего; «📖 К уроку»; повтор без ошибки; вне «учится» — только чтение; длинный шаг — CH-01
- [ ] Task: Реализация (`dmg-ui-author` flash): экран `stepDone`, действие `complete` на карточке шага, «К текущему шагу» на экранах программы
- [ ] Task: Ревью (`dmg-reviewer` Opus); правки — flash
- [ ] Task: Conductor - User Manual Verification 'Фаза 3: Прохождение шага' (Protocol in workflow.md)

**Приёмка:** `scode`-тесты и снимки `stepDone` трёх уровней; тест идемпотентного повтора; «Выполнено» только у текущего шага живой записи — тест экрана; длинный шаг проходит CH-01 на сборке; гейт зелёный. Закрывает критерии 3 (кроме входа из хаба), 4.

## Фаза 4: Хаб и записи

- [ ] Task: Бриф Ф4 (`dmg-tech-lead` Sonnet `high`) — состояния хаба именованными примерами, правило выбора в `description` (Р-15); приёмка — Opus
- [ ] Task: Red (`dmg-test-designer` Sonnet `high`): состояния «учится / программа пройдена / итог ×3 / поток завершён / ушёл»; живая — сразу; одна запись — сразу; «🗂 Вся моя учёба» — все записи, включая брошенные и снятые, порядок; «🤔 Что дальше?» на карточке всегда, недоступный выбор — отказ с причиной; «📋 Мой поток»; кнопка меню при любой записи, гостю — нет
- [ ] Task: Реализация (`dmg-ui-author` flash): сторис `myStudy`, хаб и список записей, вход приложения, `menuButtons` моста `learning`
- [ ] Task: Ревью (`dmg-reviewer` Opus); правки — flash
- [ ] Task: Conductor - User Manual Verification 'Фаза 4: Хаб и записи' (Protocol in workflow.md)

**Приёмка:** каждое состояние хаба — пример с тестом загрузки и снимком; из хаба в одно нажатие на текущий шаг; окончивший и ушедший видят кнопку и хаб в своём состоянии (e2e на `BridgeWorld`); граф показывает вход `myStudy` и связь с `viewProgram`; гейт зелёный. Закрывает критерии 3 (вход из хаба), 5, часть 8.

## Фаза 5: Прогресс и соседи

- [ ] Task: Постановка среза (оркестратор, По образцу) — S06 как есть, выходы, «Вы записаны» → «🎓 Моя учёба»
- [ ] Task: Red (`dmg-test-designer` Sonnet): прогресс по состояниям («чужой поток», «снимок не найден»), выходы; «Вы записаны» с кнопкой вместо инструкции
- [ ] Task: Реализация (`dmg-ui-author` flash)
- [ ] Task: Ревью (`dmg-reviewer` Opus); правки — flash
- [ ] Task: Conductor - User Manual Verification 'Фаза 5: Прогресс и соседи' (Protocol in workflow.md)

**Приёмка:** снимки прогресса по состояниям, «Темп и усидчивость» — паритет; «Вы записаны» без инструкции, с кнопкой; гейт зелёный. Закрывает часть критерия 2.

## Фаза 6: Уведомления и исходы ментора

- [ ] Task: Бриф Ф6 (`dmg-tech-lead` Sonnet); приёмка — Opus
- [ ] Task: Red (`dmg-test-designer` Sonnet `high`): «программа пройдена» — ментору; итог → одно сообщение студенту со ссылкой на «Что дальше?» по каждому исходу; смена исхода — без второго; «Поток завершён» — тема и группа; «Тема скоро удалится» — ссылка на «Что дальше?» сохранена; без Telegram — пропуск; «Что дальше?» по трём исходам
- [ ] Task: Реализация (`dmg-ui-author` flash): два `NotificationDef`, сужение `streamCompleted` (примеры, снимки; `GraduateChoice` остаётся у `topicRemovalSoon`), «Что дальше?»; `mentor/stories/monitor.ts` — три кнопки исхода, подписи, счётчик; тип `StreamDispatch` в `core/`
- [ ] Task: Аудит (`dmg-security-auditor` Opus) — желание из экрана, данные в уведомлениях; ревью (`dmg-reviewer` Opus `high`); правки — flash
- [ ] Task: Conductor - User Manual Verification 'Фаза 6: Уведомления и исходы ментора' (Protocol in workflow.md)

**Приёмка:** уведомления доходят по одному разу; тест «смена исхода — второго сообщения нет»; `monitor.test.ts` покрывает три исхода; кнопочный `invite` конца модуля не вызывается; аудит без блокеров; гейт зелёный. Закрывает критерий 6 (UI), часть 2.

## Фаза 7: Мост, удаление, пакет, итог

- [ ] Task: s0 (flash) — таблица TST-08 по удаляемым тестам, сессии `data/bot` с якорями `learning`
- [ ] Task: Бриф Ф7 (`dmg-tech-lead` Sonnet `high`); приёмка — Opus
- [ ] Task: Мост (`dmg-test-designer` Sonnet → `dmg-ui-author` flash): мост-контроллер `learning` — старые коды `learning:*` → ближайший экран, `/link`; e2e моста
- [ ] Task: Совместимость данных (`dmg-data-keeper` flash): сессии `data/bot`, снимки `data/conversations/` — без записи
- [ ] Task: Удаление (`migrator` flash): `controllers/learning`, `LearningController` в `create-ui-app.ts`, `Routes` учёбы, `ui-spec.md`; тесты — по таблице, строка на удаление
- [ ] Task: Пакет `dmg-ui` (Р-14, `platform-edit.md`): правило читаемости графа в процессе пакета — текст согласовать с Нурболатом до коммита; ссылка у ролей проекта; вывод о правках `dmg-core`/`dmg-ui`; находки о логике экрана — в заготовку `roadmap/ui-screen-logic.md` (Р-15, правок пакета нет)
- [ ] Task: Документы (`documentarian` flash, сверка Opus): `controllers-transition.md`, `controller-to-dmg-ui.md`, концепция завершения в `platform/domain/docs/`, `bot-controller.md`, `content-nav.md`, `deepseek.md`, `deferred-features.md`
- [ ] Task: Ревью (`dmg-reviewer` Opus); правки — flash
- [ ] Task: Финальный гейт — `CI=true bun test` против базовой линии (категории красных), `check`, `arch:check`, `dmg:check`, `graph`
- [ ] Task: `summary.md` (Opus) — «было → стало», «чего мост не воспроизводит», TST-08, расход моделей, решения по данным исходов, вывод Р-14/Р-15, чек-лист ручной проверки на тестовом мире
- [ ] Task: Conductor - User Manual Verification 'Фаза 7: Мост, удаление, пакет, итог' (Protocol in workflow.md)

**Приёмка:** `grep -rn "controllers/learning\|LearningController" --include=*.ts . | grep -v node_modules` пуст; e2e «старая кнопка → экран» зелёный; падение числа тестов объяснено строками TST-08; данные не записывались; правило в пакете согласовано; находки Р-15 — в заготовке; финальный гейт зелёный. Закрывает критерии 1, 7, 8, 9, 10.
