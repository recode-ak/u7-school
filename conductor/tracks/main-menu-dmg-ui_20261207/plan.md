# План: `main-menu-dmg-ui_20261207` — главное меню и `/start` на `dmg-ui`

> Черновик фаз — техразведка `dmg-tech-lead` (Sonnet, 2026-12-07), сборка и приёмка — Opus, 2026-12-07.

[Spec](./spec.md). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), DeepSeek — [deepseek.md](../../architecture/deepseek.md), токены — [token-economy.md](../../architecture/token-economy.md), перевод контроллера — [ui/controller-to-dmg-ui.md](../../architecture/ui/controller-to-dmg-ui.md). Образец — `mentoring-dmg-ui` ([spec](../../archive/mentoring-dmg-ui_20261206/spec.md), [итог](../../archive/mentoring-dmg-ui_20261206/summary.md)). Гейт фазы — `bun run check` (с `arch:check`, `dmg:check`), `graph` без нарушений. Коммиты — только файлы трека, явными путями, ветка `main-menu-dmg-ui`, без push. Пакеты — `dmg-core` `v0.13.0`, `dmg-ui` `v0.19.0`; правка пакета — только если спайк Ф1 найдёт пробел ([platform-edit.md](../../architecture/platform-edit.md)).

## Модели и усилие

- **Бриф — Sonnet** (`dmg-tech-lead`), **приёмка брифа — Opus**. **Red — Sonnet** (`dmg-test-designer`).
- **UI с видимым поведением — Sonnet** (`dmg-ui-author`). **Flash** — механика: удаление старого, перенос тестов, примеры и снимки по готовым экранам.
- **Ревью фазы — Opus.** Два красных круга flash по одной причине — шаг на Sonnet; по разным — разбор оркестратора.
- После каждого автора — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии брифа; перед коммитом — полный `bun run check`; строка расхода — «Пилот ролей» `summary.md`.

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 База и спайк | Спайк — снимает запуск: доступность по `isSchoolMentor()`, изоляция отказа двери, `TelegramMenu`, `/start` при живой анкете, связь `home` ↔ модули | Sonnet `high` | — | спайк Sonnet `high` (код выбрасывается) | Opus (приёмка вывода) |
| Ф2 Модуль `home` | Стандарт — новый модуль UI, точка входа приложения | Sonnet `high` | Sonnet `high` | `gen ui-module` и примеры — flash; экран и доступность — Sonnet | Opus `high` |
| Ф3 Отзывы на хабах и C-DEBT-72 | По образцу — двери на готовых экранах по чтению UC | оркестратор | Sonnet | Sonnet | Opus |
| Ф4 Переключение входа | Стандарт — граница доверия: маршрутизация апдейтов, регистрация, админ-команда | Sonnet `high` | Sonnet `high` | Sonnet | Opus `high`; `dmg-security-auditor`, `dmg-data-keeper` |
| Ф5 Снятие старого меню | По образцу — механика по списку брифа | Sonnet | Sonnet (TST-08) | flash | Opus |
| Ф6 Машинные проверки | Стандарт — правило без образца, ложные срабатывания | Sonnet | Sonnet (пример нарушения) | Sonnet | Opus |
| Ф7 Документы и итог | По образцу | оркестратор | — | оркестратор; `documentarian` Sonnet | Opus |

Нурболата спрашиваем только о стратегическом (herald, таймаут 180 с, Автопилот).

## Риски

- **Связь `home` ↔ модули:** меню ведёт в хабы `school`, `courses`, `learning`, `mentoring`, а их «🏠 Меню» — обратно в `home`. Встречные связи модулей UI уже есть (`learning` ↔ `streams`); спайк Ф1 проверяет `arch:check` и граф (UI-37, DISC-UI-28). Запасной путь — выход `mainMenu`, разрешаемый в сборке раннера.
- **Отказ чтения одной двери:** сейчас упавший мост скрывает только свою кнопку; в `dmg-ui` отказ `load` может уронить весь экран меню. Спайк Ф1; без изоляции — меню без двери с `warn`, а не ошибка экрана.
- **`/start` посреди анкеты:** беседа отвечает, диспетчер ставит якорь `hold` — ввод анкеты снимается, как прежний `reopen`. Сценарий-тест в Ф4.
- **Старые кнопки прошлых сообщений:** `app:main-menu`, `app:help`, коды мост-контроллеров. Мост-контроллеры остаются приёмниками (Р-6); `app:*` — передача в беседу.
- **Сессии `data/bot`:** пути `app/menu`, якоря мостов после снятия меню не падают — тест на синтетической сессии; `data/` не читаем.
- **Снимки `data/conversations/`, ссылки `data/links/`:** смена входа `start` с хаба школы на меню — `dmg-data-keeper` в Ф4.
- **Регистрация гостя:** `ensure-registered.ts` срабатывал и на события групп старого механизма; `TelegramGuests` покрывает личный чат, группы сообщества и студентов — бриф Ф4 сверяет покрытие до удаления (T-DEBT-16).
- **`TelegramMenu` против `BotCommandMenu`:** раннер снимает списки областей «по умолчанию» и «личные чаты» (там команды пробных запусков на том же токене); пакет может этого не делать — спайк Ф1, при пробеле `BotCommandMenu` остаётся (Р-9).
- **Отзывы:** студент с живой кампанией, но без «🎓 Моя учёба» в меню (запись не возвращается `listOwnStudents`) потеряет вход — спайк Ф1 проверяет по домену.
- **Тесты состава меню:** `core/ui-app.test.ts`, `create-ui-app.test.ts`, `ui/open-school-bot*.test.ts`, мост-контроллеры `*.test.ts` (`menuButtons`), e2e `main-menu`, `transport`, `guest-registration`, `tests/helpers/legacy-school-hub.ts`, `test-bot-transport.test.ts` — перечень и судьба по TST-08 в брифах Ф4/Ф5.

---

## Фаза 1: База и спайк [checkpoint: f12960d]

- [x] Task: Базовая линия — `bun run check`, `CI=true bun test` (число тестов, время), `bun run graph` (узлы, рёбра), версии `dmg-core`/`dmg-ui`; числа — в `summary.md`. **Критерий:** числа записаны, всё зелёное до первой правки `279fba7`
- [x] Task: Бриф-спайк Ф1 (`dmg-tech-lead`) — вопросы: (1) доступность двери по `isSchoolMentor()`/админу в `availability` экрана; (2) отказ чтения одной двери не роняет экран меню; (3) `TelegramMenu` покрывает `BotCommandMenu` (снятие областей, `start`, `study`, `help`, `cancel`, `link`); (4) `/start` без параметра беседе при живой анкете — якорь `hold`; (5) переход `to` из экранов модулей в `home` и обратно — `arch:check`, граф; (6) кнопка «❓ Помощь» как действие экрана, отвечающее общей справкой; (7) студент с живой кампанией без записей `listOwnStudents`. **Критерий:** на каждый вопрос — ответ «как» или пробел пакета с местом правки `1d75e93`
- [x] Task: Спайк (Sonnet `high`) на копии в scratchpad — только вопросы брифа, код выбрасывается; вывод — в бриф Ф2/Ф4. **Критерий:** вывод принят оркестратором; пробел пакета — эскалация по `platform-edit.md` или запись в `debt.md` пакета `fd7da3a`
- [x] Task: Conductor - User Manual Verification 'Фаза 1: База и спайк' (Protocol in workflow.md) `f12960d`

**Приёмка:** базовая линия в `summary.md`; ответы спайка на 7 вопросов записаны; решение о правке пакета принято. Готовит ФР-1…ФР-6.

## Фаза 2: Модуль UI `home` (Р-1, Р-3, Р-4, Р-10) [checkpoint: dcf6a19]

- [x] Task: Бриф Ф2 (`dmg-tech-lead`) — каркас `gen ui-module home` (D-OS-7), экран меню и сторис-корень, порядок дверей, доступность (Р-10), текст приветствия (Р-4), «❓ Помощь» и справка экрана (Р-3), точка `start` → меню, примеры по составам ролей (гость, студент, ментор школы, админ, студент-ментор, отказ одной двери); тесты, закрепляющие `entries.start` → хаб школы (`open-school-bot*.test.ts`, граф); приёмка — Opus. **Критерий:** бриф принят, перечень тестов «что защищал → где покрыто» `06d5d73`
- [x] Task: Red (`dmg-test-designer`) — состав и порядок по ролям (снимки превью), доступность, справка, вход `start`. **Критерий:** red падают по существу `23e1f5f`
- [x] Task: Реализация — каркас и примеры (flash), экран и доступность (Sonnet). **Критерий:** red зелёные, граф без нарушений, вход `start` графа — меню `23e1f5f`
- [x] Task: Ревью (Opus `high`); гейт. **Критерий:** замечаний «блокирует» нет `23e1f5f`
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Модуль UI home' (Protocol in workflow.md) `dcf6a19`

**Приёмка:** снимки меню по ролям, «Отзывов» в меню нет; гейт зелёный. Закрывает ФР-1, критерий 2.

## Фаза 3: Отзывы на хабах и C-DEBT-72 (Р-2, Р-11)

- [ ] Task: Постановка (оркестратор) — дверь «✍️ Написать отзывы» на хабе «Моя учёба» (`frontend/learning/logic/src/my-study/study-hub.scode.ts`) по живым кампаниям с ролью субъекта и на «Мои потоки» (`frontend/mentoring/logic/src/my-streams/`) с ролью ментора; переход в хаб отзывов `write-reviews`; «➕ Создать поток» — по праву создания. **Критерий:** постановка в `plan.md` под задачей
- [ ] Task: Red (`dmg-test-designer`) — видимость двери (кампании нет / есть с ролью / есть с чужой ролью / отказ чтения), «➕ Создать поток» без права. **Критерий:** red падают по существу
- [ ] Task: Реализация (Sonnet); примеры и снимки. **Критерий:** red зелёные
- [ ] Task: Ревью (Opus); гейт. **Критерий:** замечаний «блокирует» нет
- [ ] Task: Conductor - User Manual Verification 'Фаза 3: Отзывы на хабах' (Protocol in workflow.md)

**Приёмка:** критерии 3 и 8 spec; гейт зелёный. Закрывает ФР-4 (двери), ФР-8.

## Фаза 4: Переключение входа (ФР-2, ФР-3, ФР-5, ФР-6)

- [ ] Task: Бриф Ф4 (`dmg-tech-lead`) — `UpdateRoutes` (`/start`, `/help`, `/cancel`; живая анкета), выходы `mainMenu`/`study` из `LEGACY_EXIT_CODES` → переходы, тексты `closed`/`unknownRef`, `app:main-menu`/`app:help` анкеты и старых сообщений → беседа, регистрация только `TelegramGuests` (покрытие против `ensure-registered.ts`), `/log_level` в оболочке раннера (Р-7), меню команд (Р-9 по выводу Ф1), кнопки меню мост-контроллеров сняты (`menuButtons` мостов `school`, `course`, `learning`, `peer-review`, `mentor`); тесты маршрутизации и мостов по TST-08; приёмка — Opus. **Критерий:** бриф принят
- [ ] Task: Red (`dmg-test-designer`) — маршруты команд (с анкетой и без), `/start` новым человеком регистрирует гостя, «🏠 Меню» из модулей и «⬅️ Меню» анкеты → меню беседы, старые `app:*`, `/log_level` админ / не-админ, сессия со старыми путями `app/menu` и якорями мостов не падает. **Критерий:** red падают по существу
- [ ] Task: Реализация (Sonnet). **Критерий:** red зелёные; в `LEGACY_EXIT_CODES` только `questionnaire`
- [ ] Task: `dmg-data-keeper` — снимки `data/conversations/` и `data/links/` после смены входа `start`, сессии `data/bot` (по схеме и фикстурам, живые данные не читать). **Критерий:** вердикт записан
- [ ] Task: `dmg-security-auditor` — маршрутизация апдейтов, доступность дверей, `/log_level`, регистрация гостя. **Критерий:** находок `error` нет или закрыты
- [ ] Task: Ревью (Opus `high`); гейт. **Критерий:** замечаний «блокирует» нет
- [ ] Task: Conductor - User Manual Verification 'Фаза 4: Переключение входа' (Protocol in workflow.md)

**Приёмка:** критерии 1, 4, 5 spec; гейт зелёный.

## Фаза 5: Снятие старого меню (ФР-7, T-DEBT-16, T-DEBT-18, C-DEBT-60)

- [ ] Task: Бриф Ф5 (`dmg-tech-lead`) — список удаляемого: `AppController`, меню и команды в `U7BotUiApp` (что остаётся анкете), `core/u7-menu.ts`, `collectMenuButtons`, `ensure-registered.ts`, `BotCommandMenu` (по Р-9), `LegacySchoolHub` и e2e `main-menu`/`transport`/`guest-registration`, мёртвый код заготовки, поля `UiAppBundle`; тесты — «что защищал → где покрыто»; C-DEBT-60 — `#`/`public` в правленых файлах `core/**`, `infra/**`; приёмка — Opus. **Критерий:** бриф принят
- [ ] Task: Red/пересмотр тестов (`dmg-test-designer`) — тесты, переписываемые на беседу (сценарии `main-menu`, `guest-registration`); удаляемые — по списку. **Критерий:** список согласован с брифом
- [ ] Task: Удаление (flash). **Критерий:** `grep` критерия 6 spec пуст; гейт зелёный
- [ ] Task: Ревью (Opus); гейт. **Критерий:** замечаний «блокирует» нет
- [ ] Task: Conductor - User Manual Verification 'Фаза 5: Снятие старого меню' (Protocol in workflow.md)

**Приёмка:** критерий 6 spec; строки TST-08 — в `summary.md`.

## Фаза 6: Машинные проверки (ФР-9, C-DEBT-65, TST-09)

- [ ] Task: Постановка (`dmg-tech-lead`) — правило C-DEBT-65 (признак `isMentor\(\)|hasRole\('MENTOR'\)` в Корне вне `platform/domain/src/user/` и тестов) и TST-09 (тесты схемы `params` и состава приложения в `*.ui-app.test.ts`, DISC-OS-12) в `runProjectChecks` (`scripts/arch-check.ts`, образец — `scripts/ui-code-scanner.ts`); прогон по дереву — нарушения перечислить. **Критерий:** признаки и исключения заданы
- [ ] Task: Red (`dmg-test-designer`) — пример нарушения для каждого правила ловится, чистое дерево проходит. **Критерий:** red падают по существу
- [ ] Task: Реализация (Sonnet); найденные на дереве нарушения — исправлены или в долг. **Критерий:** `arch:check` зелёный
- [ ] Task: Ревью (Opus); гейт. **Критерий:** замечаний «блокирует» нет
- [ ] Task: Conductor - User Manual Verification 'Фаза 6: Машинные проверки' (Protocol in workflow.md)

**Приёмка:** критерий 7 spec.

## Фаза 7: Документы и итог

- [ ] Task: Долг — C-DEBT-58 переписан, C-DEBT-41 сужен, C-DEBT-65, C-DEBT-72, T-DEBT-16, T-DEBT-18 закрыты, C-DEBT-60 — Место сужено. **Критерий:** `docs --check` зелёный
- [ ] Task: Документы — `controllers-transition.md`, `questionnaire-redesign.md` (что осталось на мосте), `release-check.md` (кейсы меню, отзывов, `/start`), `docs/ux.md` (если меняется принцип), `tech-stack.md` (если меняется меню команд), решения — `decisions.md`; заготовка `main-menu-dmg-ui.md` и кандидат в `tracks.md` сняты. **Критерий:** `docs --check` и `check` зелёные
- [ ] Task: Финальный гейт — `CI=true bun test` против базовой линии, триаж. **Критерий:** регрессов нет
- [ ] Task: `summary.md` — «было → стало», TST-08, расход моделей, чек-лист ручной проверки, решения без ответа. **Критерий:** критерий 10 spec
- [ ] Task: Conductor - User Manual Verification 'Фаза 7: Документы и итог' (Protocol in workflow.md)

**Приёмка:** критерии 9, 10 spec; хвосты приёмки разобраны (`summary-tails.md`).
