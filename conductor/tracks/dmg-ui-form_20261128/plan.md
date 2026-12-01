# План: `dmg-ui-form_20261128` — форма: ядро, мастер чата, форма web

[Spec](./spec.md), заготовка — [roadmap/dmg-ui-form.md](../../roadmap/dmg-ui-form.md). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), правка пакета — [platform-edit.md](../../architecture/platform-edit.md).

**Где код.** Ф1–Ф6 — репо `~/dev/tools/dmg/dmg-ui` (TDD и документация пакета, вход — `llms.txt`); гейт фазы — `bun run check` и `bun run smoke` там, коммиты — там, SHA пакета — в отметке задачи. Файлы трека (план, брифы `slices/`, `summary.md`) — в `conductor/` u7-school. Ф7 — u7-school.

**Параллельный трек.** В u7-school идёт `streams-dmg-ui_20261127` (другая сессия, незакоммиченные правки в рабочем дереве):

- коммиты u7-school этого трека — **только по явным путям** своих файлов (`git add <путь>` / `git commit -- <пути>`), без `git add -A`, `-a`, `.`;
- **выпуск версии `dmg-ui`** (версия, тег) — по очереди с той сессией: перед выпуском сверить `git tag` и `git log` пакета, номер — следующий свободный;
- **push пакета и тег — с подтверждения Нурболата** (вопрос herald без таймаута);
- **Ф7 (подъём тега в u7-school, `package.json`, `bun.lock`) и проверка на боте школы — только после завершения `streams-dmg-ui_20261127`** (трек `[x]` в `tracks.md`, `summary.md`); до того — стоп после Ф6 и `herald notify`.

## Модели и усилие

Платформа и новый API пакета — исполнители сильнее, чем в треках по образцу (token-economy § 2): бриф — `dmg-tech-lead` Sonnet, приёмка брифа — Opus (оркестратор); red — Sonnet; ревью фазы — Opus. Дважды красный гейт по одной причине — шаг на модель выше.

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 Ядро формы | Стандарт — новый API пакета, граница доверия (секрет, скрытые поля на сервере) | Sonnet `high` | Sonnet `high` | Opus `high` (`dmg-ui-author`) | Opus `high` + аудит Opus |
| Ф2 Выбор и условия | Стандарт — контракт `FieldShape`, UI-27, новое правило графа | Sonnet | Sonnet `high` | Opus (`dmg-ui-author`) | Opus |
| Ф3 Мастер чата | Спайк → Стандарт — вопрос: влезает ли полоса шагов (короткая и «бегущая строка») в ~32 знака и бюджет CH-01, правка на месте множественного выбора в `MemoryMessenger`; снимает только запуск | Sonnet `high` | Sonnet `high` | спайк — Opus; автор — Opus `high` | Opus `high` + аудит Opus |
| Ф4 Telegram | По образцу — своего кода почти нет (Р-13), сквозной сценарий и проверки | оркестратор | Sonnet | Sonnet (`dmg-ui-author`) | Opus |
| Ф5 Web | Стандарт — контракт `subscribe`/`snapshot`/`bind`, реестр виджетов, `PageFormModel` на ядре | Sonnet `high` | Sonnet | Opus (`dmg-ui-author`) | Opus + аудит Opus (провод, секрет) |
| Ф6 Учебный набор, документы, версия | Стандарт (набор) + По образцу (документы, версия) | Sonnet | Sonnet | набор — Sonnet; документы и роли — Sonnet; версия — оркестратор `low` | Opus; `documentarian` Sonnet |
| Ф7 Подъём в u7-school | По образцу — перенос тега, поломки по «Что сломано» | оркестратор | — | flash (`migrator`, подъём); документы — оркестратор | Opus |

`dmg-ux` (Sonnet) — в брифах Ф1, Ф3, Ф5: тексты и состояния, путь человека в мастере и в web. `dmg-data-keeper` (flash) — в Ф3 (снимок `version: 1`, Р-20) и Ф7 (только фикстуры, `data/` не читать). Шаги с риском лишних кругов: автор Ф3 (самая большая фаза — при затяжке «множественный выбор и страницы» выделить в Ф3б), автор Ф5 (смена модели состояния страницы).

---

## Фаза 1: Ядро формы (`packages/core`)

- [x] Task: Базовая линия — в u7-school: `bun run check`, `CI=true bun test`, `bun run graph` (узлы, рёбра); в `dmg-ui`: `bun run check`, `bun run smoke`, число тестов, версия `0.11.0` и `git describe`; числа — в `summary.md` `c37e4ed`
- [x] Task: Бриф Ф1 (`dmg-tech-lead` Sonnet `high`, `dmg-ux` Sonnet — тексты готовности, «Ничего не изменилось», «задано»); приёмка — Opus — `slices/f1.md` `dc53f9d`
    - [x] имена API `InputForm` поверх `ActionInput`/`FieldDescription`/`SchemaCheck`; место состояния; форма черновика JSON
    - [x] Р-21: запись `catches` с полем и правило графа «поле есть во входе действия»
    - [x] Р-22: поддержка `expectedVersion` в `dmg-core@0.10.0` (D-57) — нет нужного — **стоп и вопрос Нурболату**
    - [x] стабильный `requestId` черновика и его путь до вызова UC (D-56)
    - [x] DEBT-UI-56 (формат даты в виде поля) — закрыть в Ф1 или уточнить
- [ ] Task: Red (`dmg-test-designer` Sonnet `high`): операции Р-3 — создание и правка, «Ничего не изменилось», секрет при правке (Р-5), скрытые поля (не обязательны, не в входе, значение помнится), `v.forward`, `reject()` через `catches` с полем, `requestId` и `expectedVersion` в `submit()`, круговой тест черновика JSON; тесты `ActionInput` — пересмотр целиком (TST-08)
    - Пауза (2026-12-01, claude): трек начат не по указанию, Нурболат остановил — продолжать отсюда по его команде; бриф `slices/f1.md` принят, вопрос `q_5owf7n9rqu` (`v.forward`) — ответ A: правка `dmg-core` сейчас (А-2 брифа); при продолжении — добавить в план фазу правки `dmg-core` (перевод схемы с межполевыми проверками в JSON Schema, выпуск, подъём `peerDependencies`)
- [ ] Task: Реализация (`dmg-ui-author` Opus `high`): `InputForm`, `catches` с полем, правило графа; гейт `dmg-ui` зелёный; коммит в `dmg-ui`
- [ ] Task: Ревью (`dmg-reviewer` Opus `high`) и аудит (`dmg-security-auditor` Opus): секрет не попадает в снимок и итог; сервер отбрасывает скрытые поля той же проверкой ядра; правки — автор
- [ ] Task: Conductor - User Manual Verification 'Фаза 1: Ядро формы' (Protocol in workflow.md)

**Приёмка:** тесты ядра по списку red зелёные; `grep` разбора схемы (`v.`/`JsonSchema`) в `packages/chat-ui/src` и `packages/web-ui/src` вне ядра не прибавился; `bun run check` и `bun run smoke` в `dmg-ui` зелёные. Закрывает критерий spec 1.

## Фаза 2: Выбор и условные поля (ядро и граф)

- [ ] Task: Бриф Ф2 (`dmg-tech-lead` Sonnet); приёмка — Opus — `slices/f2.md`: вид `choices`, раскладка «ряд», `fieldWhen` и язык условий, новый ID правила (по `conductor/architecture/numbering.md`, префикс `UI` — владелец `dmg-ui`), `JsonSchemaView` для UI-27
- [ ] Task: Red (`dmg-test-designer` Sonnet `high`): `FieldDescription` даёт `choices` (`v.array(v.picklist)` и массив строк с `choices` кода) и «ряд»; `limitsText()` — «от N до M»; UI-27 пропускает массив скалярного выбора и ловит прочие массивы и объекты; условия `in` (пересечение у множественного), `filled`, `all`/`any`/`not`; маршрут и «Шаг N/M» меняются с ответами; ссылка условия на себя или на поле ниже — нарушение с новым ID; условие видно в графе
- [ ] Task: Реализация (`dmg-ui-author` Opus); гейт, `docs --check` в `dmg-ui` зелёные; коммит в `dmg-ui`
- [ ] Task: Ревью (`dmg-reviewer` Opus); правки — автор
- [ ] Task: Conductor - User Manual Verification 'Фаза 2: Выбор и условные поля' (Protocol in workflow.md)

**Приёмка:** тесты red зелёные; правило условий с новым ID в `docs/reference/rules.md`; `bun run check` в `dmg-ui` зелёный. Закрывает критерии 2, 3.

## Фаза 3: Мастер чата (`packages/chat-ui`)

- [ ] Task: Бриф Ф3 (`dmg-tech-lead` Sonnet `high`, `dmg-ux` Sonnet — полоса, шаг, итог, отмена, продолжение) с вопросами спайка; приёмка — Opus — `slices/f3.md`
- [ ] Task: Спайк (Opus, одноразовый тест, код выбрасывается): полоса шагов — короткая форма и «бегущая строка» с ⚠️ на счётчике в ~32 знака; правка на месте множественного выбора и страницы «Ещё» под CH-01 (`ExampleLimits`); вывод — в бриф
- [ ] Task: Снимок беседы (`dmg-data-keeper` flash): синтетический снимок `version: 1` с `draft` — путь Р-20 (сброс с фразой), «Что сломано» для `D-UI-<n>`
- [ ] Task: Red (`dmg-test-designer` Sonnet `high`): снимки шага, полосы (короткой и «бегущей»), одиночного выбора (✅, нажатие ведёт дальше), множественного (довыбор, «Выбрано: … (k из n)», предел M — отключение с причиной, снятие, страницы, текст «1 3» / «1, 3»), итога, «След.» отключена с причиной, «Очистить», отмены с подтверждением, продолжения черновика («Продолжить ввод» / «Начать заново»), `VERSION_CONFLICT`, повтора «Отправить»; одно поле — без итога; дата `ДД.ММ.ГГГГ ЧЧ:ММ` в зоне; счётчик длинного текста; старый снимок — сброс с фразой; тесты `InputDraft` — пересмотр целиком (TST-08)
- [ ] Task: Реализация (`dmg-ui-author` Opus `high`): курсор и мастер вместо `InputDraft`; гейт и `ExampleLimits` зелёные; коммит в `dmg-ui`
- [ ] Task: Ревью (`dmg-reviewer` Opus `high`) и аудит (`dmg-security-auditor` Opus): секрет не в итоге, снимке и логе; правки — автор
- [ ] Task: Conductor - User Manual Verification 'Фаза 3: Мастер чата' (Protocol in workflow.md)

**Приёмка:** снимки по списку red зелёные; CH-01 на сборке (`ExampleLimits`) зелёный; старый снимок не роняет беседу; аудит без блокеров. Закрывает критерий 4.

## Фаза 4: Telegram (`packages/tg-bot`)

- [ ] Task: Постановка среза — оркестратор (По образцу): сквозной сценарий мастера, что проверить в `telegram-checks.md`
- [ ] Task: Red (`dmg-test-designer` Sonnet): сквозной сценарий — шаг, множественный выбор правкой сообщения на месте, тост отключённой кнопки, итог и отправка
- [ ] Task: Реализация (`dmg-ui-author` Sonnet) — только если не сошлось; гейт; коммит в `dmg-ui`. Фаза пустая по коду — слить с Ф3 (строка в «Пилот ролей»)
- [ ] Task: Ревью (`dmg-reviewer` Opus)
- [ ] Task: Conductor - User Manual Verification 'Фаза 4: Telegram' (Protocol in workflow.md)

**Приёмка:** сквозной тест Telegram зелёный; проверки Telegram зелёные; своего кода форм в `packages/tg-bot` сверх имеющегося нет. Закрывает критерий 5.

## Фаза 5: Web (`packages/web-ui`)

- [ ] Task: Бриф Ф5 (`dmg-tech-lead` Sonnet `high`, `dmg-ux` Sonnet — степпер, виджеты по виду, замечание при выходе из поля); приёмка — Opus — `slices/f5.md`; при неясности контракта подписки без зависимостей — спайк одним вопросом
- [ ] Task: Red (`dmg-test-designer` Sonnet): `subscribe`/`snapshot`/`bind` без DOM (контракт `useSyncExternalStore`, store, signal — тестом формы вызова, без фреймворков); реестр «вид → виджет» с заменой; `PageFormModel` — потребитель ядра; начальные значения, замечание при выходе из поля и при «Отправить», скрытые не рисуются, «Отправить» по готовности, степпер из `route()`, `textarea` для `text`
- [ ] Task: Реализация (`dmg-ui-author` Opus); гейт, проверка в браузере (`bun run browser` или проверки web-канала пакета); коммит в `dmg-ui`
- [ ] Task: Ревью (`dmg-reviewer` Opus) и аудит (`dmg-security-auditor` Opus): провод страницы, секрет в снимке; правки — автор
- [ ] Task: Conductor - User Manual Verification 'Фаза 5: Web' (Protocol in workflow.md)

**Приёмка:** тесты red зелёные; форма учебного набора в браузере проверяется тем же движком; новых зависимостей в `package.json` пакета нет. Закрывает критерий 6.

## Фаза 6: Учебный набор, документы, версия

- [ ] Task: Учебный набор (`dmg-test-designer` Sonnet, `dmg-ui-author` Sonnet): форма создания и форма правки с одиночным и множественным выбором, условным полем, ошибкой домена на поле — добить то, что не завели в Ф3–Ф5; сквозные тесты чата, Telegram, web
- [ ] Task: Документы пакета (Sonnet): `D-UI-<n>` о форме (уточняет D-UI-47, D-UI-100, UI-27, новое правило условий; «Что сломано» — в т. ч. Р-20; «Переиграть»); гайды `frontend-tasks-fields.md`, `channel-package.md`, `telegram.md`, `web-channel*.md`; `rules.md`; `llms.txt`; `debt.md` (DEBT-UI-56)
- [ ] Task: Роли пакета (`agents/roles/dmg-ui-author.md`, `dmg-ux.md`, Sonnet): как объявить форму создания и правки, начальные значения, выбор, условия, ошибку домена на поле; как выглядит мастер
- [ ] Task: Приёмка документов — `documentarian` (Sonnet) по пакету; ревью фазы — `dmg-reviewer` Opus; правки — оркестратор
- [ ] Task: Версия `dmg-ui` (оркестратор `low`): сверить теги с сессией `streams-dmg-ui`; `version` — следующий свободный минор (`0.12.0`, если свободен); `bun run check`, `bun run smoke` зелёные; коммит и тег локально; **push `main` и тега — вопрос Нурболату herald без таймаута**
- [ ] Task: Conductor - User Manual Verification 'Фаза 6: Учебный набор, документы, версия' (Protocol in workflow.md)

**Приёмка:** `bun run check`, `bun run smoke`, `docs --check` в `dmg-ui` зелёные; `documentarian` без блокеров; тег есть, push — после «да» Нурболата. Закрывает критерии 7, 8.

## Фаза 7: Подъём в u7-school

**Предусловие:** трек `streams-dmg-ui_20261127` завершён; тег `dmg-ui` опубликован. Не выполнено — стоп и `herald notify`.

- [ ] Task: Подъём тега (`migrator` flash): `#v<тег>` во всех `package.json` (`git grep -l '"dmg-ui": "git+ssh'`), `bun install`, `bun run dmg:sync`, `bun run agents:sync`; поломки по «Что сломано» `D-UI-<n>`; `bun run check` зелёный; коммит по явным путям, в сообщении — тег и SHA пакета
- [ ] Task: Совместимость снимков (`dmg-data-keeper` flash) — только на фикстурах (`DB_DIR=./data/fixtures`), живые `data/` не читать и не трогать: беседа с черновиком старого формата — сброс с фразой (Р-20)
- [ ] Task: Проверка на боте школы (тестовый мир `bun run dev:fixtures`, персона — `runners/u7-bot/scripts/dev-persona.ts`): ввод кодового слова (`stream-enroll`, одно поле, секрет — без итога, сразу), ввод отзыва (`review-input`, длинный текст, счётчик, отказ схемы повторяет поле), действия с `uuid`-входом — без ввода, отмена, продолжение после ухода; секрет не в снимке беседы; узлы и рёбра `bun run graph` — против базовой линии
- [ ] Task: Документы u7-school (оркестратор): `docs/ux.md` — форма для человека (ввод по шагам, итог, отмена, продолжение, выбор); `conductor/architecture/ui/controller-to-dmg-ui.md` — образец экрана с формой, начальные значения, `catches` с полем; `dmg-test-designer` или общий блок — если появились правила тестов формы; `roadmap/streams-group-wizard.md` — ссылка на готовую форму; `docs --check` зелёный
- [ ] Task: Ревью (`dmg-reviewer` Opus)
- [ ] Task: Conductor - User Manual Verification 'Фаза 7: Подъём в u7-school' (Protocol in workflow.md)

**Приёмка:** `bun run check` и `arch:check` зелёные; формы школы работают на тестовом мире; документы ФР-11; граф — против базовой линии. Закрывает критерий 9.

## Завершение трека

- [ ] Task: Финальный гейт — `CI=true bun test` в обоих репо против базовой линии, триаж красных, строки TST-08 удалённых тестов — в `summary.md`
- [ ] Task: Итог — `summary.md` (решения без ответа — Автопилот п. 8), хвосты приёмки — `summary-tails.md`; `tracks.md` — `[x]`, очередь — п. 12ф вычеркнут; архивация по [workflow.md](../../workflow.md)
