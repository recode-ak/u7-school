# План: `dmg-ui-form_20261128` — форма: ядро, мастер чата, форма web

[Spec](./spec.md), заготовка — [roadmap/dmg-ui-form.md](../../roadmap/dmg-ui-form.md). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), правка пакета — [platform-edit.md](../../architecture/platform-edit.md).

**Где код.** Ф1, Ф2–Ф6 — репо `~/dev/tools/dmg/dmg-ui` (TDD и документация пакета, вход — `llms.txt`); гейт фазы — `bun run check` и `bun run smoke` там, коммиты — там, SHA пакета — в отметке задачи. Ф1б — репо `~/dev/tools/dmg/dmg-core` (гейт и коммиты там). Файлы трека (план, брифы `slices/`, `summary.md`) — в `conductor/` u7-school. Ф7 — u7-school.

**Параллельная работа.** Трек `streams-dmg-ui_20261127` завершён и заархивирован 2026-12-01 (`e3b52bf`) — условие Ф7 выполнено. Остаётся:

- коммиты u7-school этого трека — **только по явным путям** своих файлов (`git add <путь>` / `git commit -- <пути>`), без `git add -A`, `-a`, `.`;
- **выпуск версии** `dmg-core` и `dmg-ui` — перед выпуском сверить `git tag` и `git log` пакета, номер — следующий свободный;
- **push пакета и тег — с подтверждения Нурболата** (вопрос herald без таймаута).

## Модели и усилие

**DeepSeek по ходу работы** (Нурболат, 2026-12-01: «применяй deepseek по ходу работы»; правила — [deepseek.md](../../architecture/deepseek.md), образец — `streams-dmg-ui` Р-3). Исполнение — DeepSeek flash через `scripts/pi-role.ts <роль> <промпт> --cwd <репо пакета> --label <фаза-шаг>` (роли — `.pi/agents/` u7-school): реализация по red-тестам, правки по ревью, выжимка s0, документы, версия-механика, `dmg-ux`, `dmg-data-keeper`, `documentarian`. Sonnet — black-box red-тесты и черновик брифа `dmg-tech-lead` (по выжимке s0). Opus (оркестратор) — приёмка брифа, решения, ревью и аудит фазы. Эскалация: два красных круга flash по одной причине — шаг на Sonnet; дважды красный у Sonnet — на Opus. После фазы — строка расхода в `summary.md` (deepseek.md § 5).

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 Ядро формы | Стандарт — новый API пакета, граница доверия (секрет на сервере) | Sonnet `high` (готов) | Sonnet `high` | flash (`dmg-ui-author`) | Opus `high` + аудит Opus |
| Ф1б `dmg-core`: межполевые проверки | Стандарт — правка платформы, новое решение `dmg-core` | Opus (оркестратор) | Sonnet | flash (`migrator`); версия — flash | Opus |
| Ф2 Выбор и условия | Стандарт — контракт `FieldShape`, UI-27, новое правило графа, скрытые поля | Sonnet | Sonnet `high` | flash (`dmg-ui-author`) | Opus |
| Ф3 Мастер чата | Спайк → Стандарт — вопрос: влезает ли полоса шагов (короткая и «бегущая строка») в ~32 знака и бюджет CH-01, правка на месте множественного выбора в `MemoryMessenger`; снимает только запуск | s0 flash → Sonnet `high`; `dmg-ux` flash | Sonnet `high` | спайк — Sonnet; автор — flash | Opus `high` + аудит Opus |
| Ф4 Telegram | По образцу — своего кода почти нет (Р-13), сквозной сценарий и проверки | оркестратор | Sonnet | flash (`dmg-ui-author`) | Opus |
| Ф5 Web | Стандарт — контракт `subscribe`/`snapshot`/`bind`, реестр виджетов, `PageFormModel` на ядре | s0 flash → Sonnet `high`; `dmg-ux` flash | Sonnet | flash (`dmg-ui-author`) | Opus + аудит Opus (провод, секрет) |
| Ф6 Учебный набор, документы, версия | Стандарт (набор) + По образцу (документы, версия) | оркестратор | Sonnet | набор, документы, роли — flash; версия — оркестратор `low` | Opus; `documentarian` flash |
| Ф7 Подъём в u7-school | По образцу — перенос тега, поломки по «Что сломано» | оркестратор | — | flash (`migrator`, подъём, документы) | Opus |

`dmg-ux` (flash) — в брифах Ф3, Ф5 (Ф1 — Sonnet, сделано): тексты и состояния, путь человека в мастере и в web. `dmg-data-keeper` (flash) — в Ф3 (снимок `version: 1`, Р-20) и Ф7 (только фикстуры, `data/` не читать). Шаги с риском лишних кругов: автор Ф1 (новый API на flash — при двух красных кругах сразу Sonnet), автор Ф3 (самая большая фаза — при затяжке «множественный выбор и страницы» выделить в Ф3б), автор Ф5 (смена модели состояния страницы).

---

## Фаза 1: Ядро формы (`packages/core`) [checkpoint: 99737e8]

- [x] Task: Базовая линия — в u7-school: `bun run check`, `CI=true bun test`, `bun run graph` (узлы, рёбра); в `dmg-ui`: `bun run check`, `bun run smoke`, число тестов, версия `0.11.0` и `git describe`; числа — в `summary.md` `c37e4ed`
- [x] Task: Бриф Ф1 (`dmg-tech-lead` Sonnet `high`, `dmg-ux` Sonnet — тексты готовности, «Ничего не изменилось», «задано»); приёмка — Opus — `slices/f1.md` `dc53f9d`
    - [x] имена API `InputForm` поверх `ActionInput`/`FieldDescription`/`SchemaCheck`; место состояния; форма черновика JSON
    - [x] Р-21: запись `catches` с полем и правило графа «поле есть во входе действия»
    - [x] Р-22: поддержка `expectedVersion` в `dmg-core@0.10.0` (D-57) — нет нужного — **стоп и вопрос Нурболату**
    - [x] стабильный `requestId` черновика и его путь до вызова UC (D-56)
    - [x] DEBT-UI-56 (формат даты в виде поля) — закрыть в Ф1 или уточнить
- [x] Task: Red (`dmg-test-designer` Sonnet `high`): сценарии 1–24 брифа — операции Р-3, создание и правка, «Ничего не изменилось», секрет при правке (Р-5), `reject()` через `catches` с полем, `UI-39`, `requestId` и `expectedVersion` в `submit()`, дата (`FieldDate`), круговой тест черновика JSON; тесты `ActionInput` — пересмотр целиком (TST-08). Скрытые поля — Ф2, `v.forward` — Ф1б (бриф А-2, А-6) `dmg-ui 05acdcf`
- [x] Task: Реализация (`dmg-ui-author` flash, `pi-role.ts --cwd dmg-ui`): `InputForm`, `FieldDate`, секрет, режим правки, `catches` с полем, `UI-39`, `expectedVersion`, документы Ф1 брифа; гейт `dmg-ui` зелёный; коммит в `dmg-ui` `dmg-ui 05acdcf`
- [x] Task: Ревью (`dmg-reviewer` Opus `high`) и аудит (`dmg-security-auditor` Opus): секрет не попадает в снимок, итог и `toJSON`; сервер проверяет вход тем же `ActionInput.check`; поле из `catches` — из манифеста; правки — flash `dmg-ui 05acdcf` (два круга правок, повторное ревью без блокеров)
- [x] Task: Conductor - User Manual Verification 'Фаза 1: Ядро формы' (Protocol in workflow.md) `99737e8`

**Приёмка:** тесты ядра по списку red зелёные; критерии приёмки брифа (`grep` имён ядра в каналах не прибавился, `InputForm` в каналах нет, секрет не в снимке); `bun run check` и `bun run smoke` в `dmg-ui` зелёные. Закрывает критерий spec 1 без скрытых полей (Ф2) и `v.forward` (Ф1б).

## Фаза 1б: `dmg-core` — межполевые проверки и метка секрета [checkpoint: 16e4b0877]

Нурболат, `q_5owf7n9rqu` → A (2026-12-01): `v.check`/`v.partialCheck`/`v.rawCheck`/`v.forward(...)` в схеме входа UC и действия не валят перевод в JSON Schema (`dmg-core` `kernel/schema/json-schema.ts`, `errorMode: 'throw'`, MAN-03), замечание у поля в форме — живое (Р-8). Метка секрета (`q_h55w895mo1` → A по таймауту, 2026-12-01): `F.secret` в `dmg-core` — значение не показывается даже владельцу (кодовое слово, пароль, токен), включает маску лога `F.sensitive`; `F.sensitive` остаётся маской лога (D-86), форма подставляет такие значения как обычные. Другой репо: `~/dev/tools/dmg/dmg-core` (`v0.10.0`), затем подъём в `dmg-ui`.

- [x] Task: Бриф Ф1б (Opus, оркестратор) — `slices/f1b.md`: что делает перевод с межполевой проверкой (пропуск или пометка в JSON Schema), граница MAN-03 (прочие непереводимые действия по-прежнему ошибка), решение `D-<n>` `dmg-core` (номер — `conductor/architecture/numbering.md`), «Что сломано»; `F.secret` (метаданные, связь с маской `SensitiveMask`, решение); подъём `dmg-core` в `dmg-ui` (`devDependencies` тег, `peerDependencies` `^`) и переключение признака секрета формы (`FieldDescription`, один метод) с `F.sensitive` на `F.secret` `8e45153`
- [x] Task: Red `dmg-core` (`dmg-test-designer` Sonnet): сценарии 1–6 брифа — `toJsonSchema` с `v.check`/`v.forward(v.partialCheck(...))`/`v.rawCheck`/`v.checkItems` переводится, `v.custom` бросает как раньше, MAN-03 на UC с `v.forward` молчит; `F.secret` маскируется в логе и несёт признак; `SchemaMark` по ключу метки `dmg-core aa01e64`
- [x] Task: Реализация `dmg-core` (`migrator` flash, `pi-role.ts --cwd dmg-core`): перевод, решение, `rules.md`/документы; гейт `dmg-core` зелёный; коммит в `dmg-core` `dmg-core aa01e64`
- [x] Task: Ревью (`dmg-reviewer` Opus) `dmg-core aa01e64` (2 major — кэш обхода, место D-115/D-116; правки flash, один круг)
- [x] Task: Версия `dmg-core` (flash, механика; номер — следующий свободный минор): `bun run check` зелёный; коммит и тег локально; **push `main` и тега — вопрос Нурболату herald без таймаута** `dmg-core 55653e3` (`v0.11.0`, push — `q_si60tm8oak` → A; механика сделана оркестратором — запуск flash дороже правки одной строки)
- [x] Task: Red `dmg-ui` (`dmg-test-designer` Sonnet) на `git+file` локального тега (бриф Б-5): сценарии 7–11 — признак секрета формы только у `F.secret`, у `F.sensitive` начальное значение подставляется; `InputForm` с `v.forward` ставит замечание на поле, когда заполнены все участники; граф учебного экрана с такой схемой собирается `dmg-ui aba7800` (находка → Б-7: межполевое замечание живое)
- [x] Task: Подъём и реализация `dmg-ui` (flash): Б-4 (`FieldShape.secret`, `FieldDescription.secret` на `SchemaMark`), `devDependencies` `#v0.11.0`/`peerDependencies` `^0.11.0`; гейт и `smoke` зелёные; после push `dmg-core` — адрес GitHub, `bun install`, коммит в `dmg-ui` `dmg-ui aba7800` (ревью Opus — только minor, один круг flash; гейт 5917 / 0, `smoke` ok)
- [x] Task: Conductor - User Manual Verification 'Фаза 1б: dmg-core — межполевые проверки' (Protocol in workflow.md) `16e4b0877`

**Приёмка:** межполевая проверка в схеме входа не валит граф (`dmg-core` и `dmg-ui`); `F.secret` в `dmg-core`, форма прячет только его; замечание `v.forward` у поля в `InputForm`; решение `dmg-core` записано; тег `dmg-core` есть, push — после «да» Нурболата. Закрывает остаток критерия spec 1 (`v.forward`).

## Фаза 2: Выбор и условные поля (ядро и граф) [checkpoint: ea0a79825]

- [x] Task: Бриф Ф2 (`dmg-tech-lead` Sonnet; выжимка s0 не нужна — код Ф1 свежий); приёмка — Opus — `slices/f2.md`: вид `choices`, раскладка «ряд», `fieldWhen` и язык условий, `toggle`, `route()`, новый ID правила (по `conductor/architecture/numbering.md`, префикс `UI` — владелец `dmg-ui`), `JsonSchemaView` для UI-27; скрытые поля из Ф1 (бриф Ф1 А-6, В-9: `ActionInput.check` срезает скрытые до проверки и проверяет схему без них); очистка в правке — `q_fx4519q5o8` → A (по схеме: `null` или недоступна, `clearable`) `90b9100`
- [x] Task: Red (`dmg-test-designer` Sonnet `high`): `FieldDescription` даёт `choices` (`v.array(v.picklist)` и массив строк с `choices` кода) и «ряд»; `limitsText()` — «от N до M»; UI-27 пропускает массив скалярного выбора и ловит прочие массивы и объекты; условия `in` (пересечение у множественного), `filled`, `all`/`any`/`not`; маршрут и «Шаг N/M» меняются с ответами; ссылка условия на себя или на поле ниже — нарушение с новым ID; условие видно в графе; скрытые поля — не обязательны, не во входе `submit()` и сервера, значение помнится `dmg-ui e46831b`
- [x] Task: Реализация (`dmg-ui-author` flash); гейт, `docs --check` в `dmg-ui` зелёные; коммит в `dmg-ui` `dmg-ui e46831b` (условное поле — `v.optional`, `q_8fn2yyrtt7` → A по таймауту, А-7)
- [x] Task: Ревью (`dmg-reviewer` Opus); правки — flash `dmg-ui 290fb6d` (ревью: blocker `rebase` после `clear`, 3 major; повторное: blocker условного секрета — два круга flash)
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Выбор и условные поля' (Protocol in workflow.md) `ea0a79825`

**Приёмка:** тесты red зелёные; правило условий с новым ID в `docs/reference/rules.md`; `bun run check` в `dmg-ui` зелёный. Закрывает критерии 2, 3.

## Фаза 3: Мастер чата (`packages/chat-ui`) [checkpoint: 47ea1c0]

- [x] Task: Выжимка s0 Ф3 (flash): инвентарь `InputDraft`, `Conversations`, снимков и тестов `chat-ui`, правила с ID — файл рядом с брифом — `slices/f3-s0.md` (flash `F3-s0-form`, $0.12)
- [x] Task: Бриф Ф3 (`dmg-tech-lead` Sonnet `high` по выжимке s0, `dmg-ux` flash — полоса, шаг, итог, отмена, продолжение) с вопросами спайка; приёмка — Opus — `slices/f3.md` (отчёт `dmg-ux` — `slices/f3-ux.md`)
- [x] Task: Спайк (`dmg-test-designer` Sonnet `high`, одноразовый тест, код выбрасывается): S-1…S-4 брифа — полоса по В-8 (бюджеты 32/38, 6 строк для телефона), бюджет сообщений шагов и итога (`MessageFit`), правка на месте множественного и лесенка В-7 под `options.max`, прототип `WizardLimits` (CH-01); вывод — в бриф («Результат спайка») — СП-1…СП-14 в брифе; бюджет 32 и счётчики `←k`/`k→` — Нурболат (А-1б)
- [x] Task: Ф3-0 — ядро (red Sonnet `high`, автор flash): В-15, В-16 — `FORM_TEXTS` (экспорт, новые тексты), `valueText`, `blockOf`, `notes`, `fieldLong`; составные тесты `package-manifest`; коммит в `dmg-ui` `dmg-ui 1060d23`
- [x] Task: Ф3а-1 — `wizard/` (red-1 Sonnet `high`: сценарии 1–11, фикстура, пересмотр `input-draft.test.ts` TST-08; автор flash): `Wizard`, `WizardCursor`, `WizardAnswer`, `WizardGate`, `WizardStrip`; коммит — `dmg-ui 18aef6f`
- [x] Task: Ф3а-2 — беседа (red-2 Sonnet `high`: сценарии 12–31, 36; автор flash): `WizardForms`, `WizardReplies`, `ConversationInput`/`Outcomes`/`Screens.renewed`, `requestId` и `expectedVersion`, отказы, отмена, продолжение, `WizardLimits`; удаление `InputDraft`; тесты вне границ по А-8; коммит — `dmg-ui 5556a71`, `22174c4`
- [x] Task: Ф3а-3 — снимок (`dmg-data-keeper` flash: синтетический снимок `version: 1` с `draft`, путь Р-20; red сценарии 32–35; автор flash): версия 2, `DraftJson`, `LegacySnapshot`, фраза; секрет не в снимке; коммит — `dmg-ui ec918a3`
- [x] Task: Ф3б — множественный выбор (red-3 Sonnet `high`: сценарии 37–41; автор flash): `toggle`, «Выбрано», 🚫 варианты, «Ещё» с навигацией, лесенка В-7, текст «1 3»; гейт и `ExampleLimits` зелёные; коммит — `dmg-ui 393e402`
- [x] Task: Документы Ф3 (flash, сверка Opus): `D-UI-136` «Мастер чата» (D-UI-47 — «Заменено»), CH-01 «Ограничения», `frontend-tasks-fields.md`, `channel-package.md`; долг «секрет в сообщении человека» (А-11); `docs --check`; коммит — `dmg-ui acd34e4`
- [x] Task: Ревью (`dmg-reviewer` Opus `high`) и аудит (`dmg-security-auditor` Opus): секрет не в итоге, снимке, ссылках `confirm` и логе; `requestId` один на ввод; читатель версии 1; правки — flash — ревью: 1 blocker, 4 major; аудит: 2 medium, 5 low; правки flash 2 круга `dmg-ui 3ae57fc`, `10249b4`
- [x] Task: Conductor - User Manual Verification 'Фаза 3: Мастер чата' (Protocol in workflow.md)

**Приёмка:** снимки по списку red зелёные; CH-01 на сборке (`ExampleLimits`) зелёный; старый снимок не роняет беседу; аудит без блокеров. Закрывает критерий 4.

## Фаза 4: Telegram (`packages/tg-bot`)

- [x] Task: Постановка среза — оркестратор (Стандарт — ряды кнопок, бриф Ф3 А-3а): сквозной сценарий мастера, что проверить в `telegram-checks.md`; ряды кнопок навигации: группировка кнопок в сообщении (порт), Telegram рядами, `MemoryMessenger`, `MessageFit` — бриф `slices/f4.md`
- [x] Task: Red (`dmg-test-designer` Sonnet): сквозной сценарий — шаг, множественный выбор правкой сообщения на месте, тост отключённой кнопки, итог и отправка
- [x] Task: Реализация (`dmg-ui-author` flash) — ряды вариантов (`D-UI-137`), гейт 6844 / 0, flash $0.10 (75cc5e2)
- [x] Task: Ревью (`dmg-reviewer` Opus) — без blocker, 4 major (дубли тестов) закрыты flash (039e16d)
- [x] Task: Conductor - User Manual Verification 'Фаза 4: Telegram' (Protocol in workflow.md)

**Приёмка:** сквозной тест Telegram зелёный; проверки Telegram зелёные; своего кода форм в `packages/tg-bot` сверх имеющегося нет. Закрывает критерий 5.

## Фаза 5: Web (`packages/web-ui`) [checkpoint: 0d2319e06]

- [x] Task: Выжимка s0 Ф5 (flash): инвентарь `PageFormModel`, `PageViewState`, провода страницы и тестов `web-ui`, правила с ID — файл рядом с брифом — `slices/f5-s0.md`, $0.20
- [x] Task: Бриф Ф5 (`dmg-tech-lead` Sonnet `high` по выжимке s0, `dmg-ux` flash — степпер, виджеты по виду, замечание при выходе из поля); приёмка — Opus — `slices/f5.md`; при неясности контракта подписки без зависимостей — спайк одним вопросом — `slices/f5.md` (А-1…А-6; Q-1, Q-2 → A, оркестратор), UX — `slices/f5-ux.md` flash $0.07; спайк не нужен
- [x] Task: Red (`dmg-test-designer` Sonnet): `subscribe`/`snapshot`/`bind` без DOM (контракт `useSyncExternalStore`, store, signal — тестом формы вызова, без фреймворков); реестр «вид → виджет» с заменой; `PageFormModel` — потребитель ядра; начальные значения, замечание при выходе из поля и при «Отправить», скрытые не рисуются, «Отправить» по готовности, степпер из `route()`, `textarea` для `text`
- [x] Task: Реализация (`dmg-ui-author` flash); гейт, проверка в браузере (`bun run browser` или проверки web-канала пакета); коммит в `dmg-ui`
    - Ф5-0 ядро (red Sonnet 87 тестов, автор flash $0.09, один круг) — `dmg-ui` `010f138`; гейт 6922 / 0. Хвост к документам Ф5-2: JSDoc `form-observer.ts`, `field-bindings.ts`, типов — `D-UI-135` → `D-UI-138`
    - Ф5-1 `web-ui` — red Sonnet; **без отдельного коммита** (оркестратор, тактика): смена `PageForm`/`PageClient.submit` ломает `example` (`region-controls`, `region-frame`, `example-gestures`) и `acceptance/support/page-tab.ts` — зелёный гейт только вместе с оболочкой; гейт Ф5-1 узкий (`bun test packages/web-ui`, `tsc` без `example`), коммит Ф5-1+Ф5-2 — после оболочки. Red Sonnet: 21 красный `web-ui`, `page-forms.test.ts` удалён, `page-form-model` 50 → 35 блоков, `page-client` 269 → 277; `CodeDefect` в `WidgetRegistry` → обычный `Error` (как прочие дефекты `web-ui`, экспорт ядра не расширяем — оркестратор). Автор flash — `uf-F5-1-ui-author`, один круг, $0.16: `web-ui` + `checks` 2197 / 0, `tsc` вне `example`/`acceptance` чист, `wire/` не тронут. Отклонения приняты: `WidgetKeys`/`FormSubmitGate` — объекты с `of` (biome `noStaticOnlyClass`, прецедент `PageHistoryRecord`); `FieldInput.limitsText()` остаётся в `PageRenderer` (показ, не приведение; критерий 3 брифа — без `FieldInput` для `page-renderer.ts`). Вход Ф5-2 — 21 ошибка `tsc` в `example`/`acceptance` (отчёт автора)
    - Ф5-2 оболочка — red Sonnet (`example` 158 красных, браузер 48; `form-drafts.test.ts` удалён; `acceptance` шире А-3 — входы значениями, т. к. `submit` больше не приводит подписи); тексты счётчиков — `PAGE_TEXTS` по входу `web-ui`, без дубля в `FIELD_TEXTS` (оркестратор); обязательное «да/нет» без `initial` — радио «Да/Нет», чекбокс — только с начальным значением (Нурболат, `q_fqtrksrt1c` → A); автор Sonnet (А-5) — промпт `.cache/pi-prompts/uf-F5-2-ui-author.md`, один круг. Коммит Ф5-1+Ф5-2 — `dmg-ui` `2402d11`; `bun run check` 7002 / 0, `bun run browser` 64 / 0; `smoke` — после тега (ставит пакет из git, Ф6). Отклонения приняты: `FieldInput.limitsText()` в `RegionControls` (показ, как в `PageRenderer`; идея — `DISC-UI`), `StepperModel.reason`, `shape` без состояний чипов. Новые виджеты прогнаны автором на временном стенде в Chrome (удалён) — сценарии в браузере остаются за Ф6
    - Документы Ф5 — flash `uf-F5-docs` ($0.19), сверка — оркестратор; `dmg-ui` `8348a22`: `D-UI-138`, уточнения `D-UI-79/106/115/135`, `DEBT-UI-56` закрыт, `DISC-UI-17…19`
- [x] Task: Ревью (`dmg-reviewer` Opus) и аудит (`dmg-security-auditor` Opus): провод страницы, секрет в снимке; правки — flash
    - Ревью Opus: блокеров нет, 3 warning (W-1 «Да» подтверждения не доходит до `settle` формы; W-2 заметка отказа с полем гаснет и у жеста; W-3 шаг/фокус после серверного отказа), notes. Аудит Opus: блокеров нет; W-1 = ревью W-1, W-2 `forField` на секрете рисует открытый текст, W-3 `data/replay` — несолёный хэш входа с секретом → u7-school `D-DEBT-11` (триггер — секрет, которого нет открыто в `data/`). Правки — flash `uf-F5-fix` (9 пунктов, TDD); не берём: лишний `revision` в `submit()` ядра (чат), дубль `taskIdOf` в `acceptance`/`example-world`, слабый образец `replace` реестра — к документам Ф6
- [x] Task: Conductor - User Manual Verification 'Фаза 5: Web' (Protocol in workflow.md)

**Приёмка:** тесты red зелёные; форма учебного набора в браузере проверяется тем же движком; новых зависимостей в `package.json` пакета нет. Закрывает критерий 6.

## Фаза 6: Учебный набор, документы, версия [checkpoint: cb89617f9]

Бриф — [slices/f6.md](./slices/f6.md) (`dmg-tech-lead` Sonnet, приёмка Opus 2026-12-02: А-1…А-5).

- [x] Task: Учебный набор (`dmg-test-designer` Sonnet, `dmg-ui-author` flash): форма создания и форма правки с одиночным и множественным выбором, условным полем, ошибкой домена на поле — добить то, что не завели в Ф3–Ф5; сквозные тесты чата, Telegram, web; браузерные сценарии новых виджетов web — `checkboxes`, `textarea`, `secret` (после пересборки нет `value` и атрибутов, Enter не меняет адрес — аудит Ф5), степпер (бриф Ф5 А-4, Q-2) — dmg-ui `25e66b0` (набор, версия ядра А-7), `164b75b` (браузер)
- [x] Task: Документы пакета (flash, сверка — Opus): `D-UI-<n>` о форме (уточняет D-UI-47, D-UI-100, UI-27, новое правило условий; «Что сломано» — в т. ч. Р-20; «Переиграть»); гайды `frontend-tasks-fields.md`, `channel-package.md`, `telegram.md`, `web-channel*.md`; `rules.md`; `llms.txt`; `debt.md` (DEBT-UI-56) — dmg-ui `2ff3d1c` (D-UI-139, лист `frontend-tasks-form.md`, DEBT-UI-66, DISC-UI-20/21), правки — `ef07a45` (DEBT-UI-67)
- [x] Task: Единый регистр «ты» в текстах пакета (бриф Ф3 А-2а, Нурболат `q_7p3wwqpw0z`): прежние тексты на «вы» (`FORM_TEXTS.required`, `FIELD_TEXTS`, `CONVERSATION_TEXTS`, учебный набор) — один проход (flash); снимки и тесты; «Что сломано» `D-UI-136` — dmg-ui `0890ef0`, `fieldOf` — `a9effd9`; «Что сломано» — в шаге документов
- [x] Task: Роли пакета (`agents/roles/dmg-ui-author.md`, `dmg-ux.md`, flash): как объявить форму создания и правки, начальные значения, выбор, условия, ошибку домена на поле; как выглядит мастер — dmg-ui `2ff3d1c`
- [x] Task: Приёмка документов — `documentarian` (flash) по пакету; ревью фазы — `dmg-reviewer` Opus; правки — flash — `documentarian` блокеров нет; ревью Opus — блокер «петля конфликта в беседе» исправлен; правки flash — dmg-ui `ef07a45`
- [x] Task: Версия `dmg-ui` (оркестратор `low`): сверить теги и `git log` пакета; `version` — следующий свободный минор (`0.12.0`, если свободен); `bun run check`, `bun run smoke` зелёные; коммит и тег локально; **push `main` и тега — вопрос Нурболату herald без таймаута** — dmg-ui `5654fc3`, тег `v0.12.0` локально, smoke ok; push — вопрос `q_m4dt00qafw`
- [x] Task: Conductor - User Manual Verification 'Фаза 6: Учебный набор, документы, версия' (Protocol in workflow.md) — checkpoint `cb89617f9`

**Приёмка:** `bun run check`, `bun run smoke`, `docs --check` в `dmg-ui` зелёные; `documentarian` без блокеров; тег есть, push — после «да» Нурболата. Закрывает критерии 7, 8.

## Фаза 7: Подъём в u7-school [checkpoint: 3478d2ba1]

**Предусловие:** тег `dmg-ui` опубликован (трек `streams-dmg-ui_20261127` завершён 2026-11-29, архив — 2026-12-01). Не выполнено — стоп и `herald notify`.

- [x] Task: Подъём тегов (`migrator` flash; кодовое слово потока `enrollmentKey` — `F.sensitive` → `F.secret`, данных не касается): `dmg-ui` `#v<тег>` во всех `package.json` (`git grep -l '"dmg-ui": "git+ssh'`), `dmg-core` — тег Ф1б (`git grep -l '"dmg-core": "git+ssh'`), `bun install`, `bun run dmg:sync`, `bun run agents:sync`; поломки по «Что сломано» `D-UI-<n>`; `bun run check` зелёный; коммит по явным путям, в сообщении — тег и SHA пакета — `515a9a5ab` (бриф `slices/f7.md`; `F.secret` — только поле `key` формы, А-2; отзыв — `F.sensitive` снят с входа экрана, `q_zc04dpojjf` → A)
- [x] Task: Совместимость снимков (`dmg-data-keeper` flash) — только на фикстурах (`DB_DIR=./data/fixtures`), живые `data/` не читать и не трогать: беседа с черновиком старого формата — сброс с фразой (Р-20) — 6 снимков (5 фикстур, капсула) версии 1 без `draft` читаются; старый `draft` — T-1 `snapshot-draft-compat.test.ts` (в `515a9a5ab`); пакетная миграция не нужна; откат на 0.11.0 обнуляет беседы версии 2 (односторонне); отчёт `.cache/pi-runs/uf-F7-4-keeper.report.md`, команда подсчёта на проде — там же §3
- [x] Task: Проверка на боте школы (тестовый мир `bun run dev:fixtures`, персона — `runners/u7-bot/scripts/dev-persona.ts`): ввод кодового слова (`stream-enroll`, одно поле, секрет — без итога, сразу), ввод отзыва (`review-input`, длинный текст, счётчик, отказ схемы повторяет поле), действия с `uuid`-входом — без ввода, отмена, продолжение после ухода; секрет не в снимке беседы; узлы и рёбра `bun run graph` — против базовой линии — автоматически на `BridgeWorld` (В-8 брифа): `streams-enroll.e2e` 1–9, `peer-review-bridge.e2e` сц. 7, 7а, T-3 (признак секрета у `key`), T-1; граф 335/526 равен базе (`515a9a5ab`). Счётчика у отзыва нет (В-6). На живом боте — за Нурболатом: вид кнопок у вопроса одного поля, «ушёл по ссылке и вернулся»
- [x] Task: Документы u7-school (flash, сверка — Opus): `docs/ux.md` — форма для человека (ввод по шагам, итог, отмена, продолжение, выбор); `conductor/architecture/ui/controller-to-dmg-ui.md` — образец экрана с формой, начальные значения, `catches` с полем; `dmg-test-designer` или общий блок — если появились правила тестов формы; `roadmap/streams-group-wizard.md` — ссылка на готовую форму; `docs --check` зелёный — `0c4c5bdb6` (flash $0.07, сверка Opus: две правки — CHANGELOG, D-OS-9); правил тестов формы не появилось; `docs/backup.md` — снимок версии 2
- [x] Task: Ревью (`dmg-reviewer` Opus) — без blocker и major, 7 minor закрыты `104f8c7c7`
- [x] Task: Conductor - User Manual Verification 'Фаза 7: Подъём в u7-school' (Protocol in workflow.md) — checkpoint `3478d2ba1`

**Приёмка:** `bun run check` и `arch:check` зелёные; формы школы работают на тестовом мире; документы ФР-11; граф — против базовой линии. Закрывает критерий 9.

## Завершение трека

- [x] Task: Финальный гейт — `CI=true bun test` в обоих репо против базовой линии, триаж красных, строки TST-08 удалённых тестов — в `summary.md` — u7-school 4352 / 0, `dmg-ui` 7099 / 0, красных нет
- [x] Task: Итог — `summary.md` (решения без ответа — Автопилот п. 8), хвосты приёмки — `summary-tails.md`; `tracks.md` — `[x]`, очередь — п. 12ф вычеркнут; архивация по [workflow.md](../../workflow.md) — хвосты: `dmg-ui` `60b94e3` (D-UI-139 (7), D-UI-136, DISC-UI-22)
