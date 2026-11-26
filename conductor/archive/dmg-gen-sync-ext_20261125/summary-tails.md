# Хвосты приёмки трека `dmg-gen-sync-ext`

Разбор — 2026-11-26, отдельной сессией по шагу «Хвосты приёмки» ([workflow.md](../../workflow.md), «Завершение трека»); итог трека — [summary.md](./summary.md). По слову Нурболата сюда же сведены хвосты треков за неделю (с 2026-11-19), найденные при сверке их итогов с кодом.

## Коммиты и выпуски

| Репо | Коммиты | Выпуск |
|---|---|---|
| `dmg-core` | `14a82ec` (документы, `discussion.md`), `aa14efb` (DEBT-7), `ca39696` (версия) | `v0.9.1`, `main` и тег запушены; установка из git проверена, `e2e` — ok |
| `dmg-ui` | `3407ab4` (документы, роль, долг, `discussion.md`), `f2bb66c` (версия, `dmg-core` `v0.9.1`) | `v0.7.1`, `main` и тег запушены; `smoke` из GitHub — ok |
| u7-school | `d63c9a681` (правило, мелкие правки, вход `courses`), коммит «chore(deps): dmg-core v0.9.1, dmg-ui v0.7.1» (подъём `#v0.9.1`/`#v0.7.1`, `dmg:sync`, `openai`) | не пушится — с релизом |

Гейты: `dmg-core` `check` 2359/0, `e2e` ok, `docs:covers --strict` чист; `dmg-ui` `check` 5567/0; u7-school `check` 3683/0.

## Хвосты `dmg-gen-sync-ext`

| Пункт | Откуда | Что сделано / куда ушёл |
|---|---|---|
| `applyPlan`, перенос по ширине, `PACKAGE_TEST` во входе `dmg-core/gen` | Ф5, Ф6 | идея — `dmg-core` `discussion.md` «Механика `gen` для авторов видов поставщика»; копии в `dmg-ui` — DEBT-UI-62 |
| `provider-extension.md:110`: `layout.root` назван абсолютным, CLI передаёт `'.'` | Ф5 | `'.'` задуман (JSDoc `GenLayout`) — исправлен гайд, `14a82ec` |
| У D-62, D-93, D-96, D-106 нет пометок «Уточнено D-113» | Ф9, `documentarian` | пометки добавлены, D-93 — в список «Уточняет» D-113, `14a82ec` |
| `gen-kinds.md:59-64`: первая команда примера без `--write` | Ф9, свежий читатель | исправлено, `3407ab4` |
| `gen-kinds.md:77`: «заметки печатаются всегда», часть условные | Ф9 | заметки разделены на «всегда» и «по условию» по коду `UiModuleKind`, `3407ab4` |
| `gen-kinds.md` §5: нет случая «модуля или сторис нет» | Ф9 | описано в §5; отказа нет — DEBT-UI-63 |
| `gen ui-module` для существующего модуля — коллизия и с `--adopt` | Ф9 | описано в §5; долг — DEBT-UI-64 |
| Отступы многострочного «Вставь вручную» | проба Ф9 | вывод `dmg-core` (`src/gen/main.ts`), не `dmg-ui`: DEBT-7 `dmg-core` — кто нормализует отступ, вывод или вид, не решено |
| Роль `dmg-ui-author`: «новый модуль, канал» → `frontend-tasks.md`, где их нет | Ф9 | строка разделена: сценарии — `frontend-tasks.md`; модуль, канал, вынос, кирпич — `gen-kinds.md`, `channel-package.md`, `extract-frontend-module.md`, `shared-brick.md`; `3407ab4`, в проекте — с `dmg:sync` |
| Роль `dmg-ui-author`: запреты `!:`, `init(resolve)`, `AsyncLocalStorage` из `UiCodeScanner` u7-school | Ф9 | из роли убраны; в `.agents-core/common.md` u7-school — пункт «Запреты кода фронта» |
| JSDoc `scripts/agents-sync.ts` «роли пакета `dmg-core`» | Ф9 | исправлена строка 3 (строки 10, 21 верны: `Role` и общий блок — `dmg-core`), `d63c9a681` |
| `tech-stack.md:12` «Google GenAI / Gemini» | Ф9 | → DeepSeek через SDK `openai`, `d63c9a681` |
| `@google/genai` в `package.json` нигде не импортируется | Ф9 | удалён, `d63c9a681` |
| Корневой `openai` — импортирует только `authoring/w3school`, у него своя зависимость | найдено при разборе | удалён из корня; пакет остаётся в `node_modules` через `authoring/w3school` |
| Вход трека `courses`: маркеры `// gen:*`, место `gen` в конвейере, имя модуля, мост и снимки, канал `web` | Ф9 | [controllers-transition.md](../../roadmap/controllers-transition.md) §2, «Генератор фронта» |
| Теги пакетов с правками хвостов | разбор | `dmg-core` `v0.9.1`, `dmg-ui` `v0.7.1`; u7-school поднят, роль `dmg-ui-author` доставлена `dmg:sync` |

## Хвосты треков за неделю

| Трек | Пункт | Итог |
|---|---|---|
| `dmg-ui-stories-core` | «Вход трека 2» (меню по `StoryTree`, `hint`, чекбокс, `PageForm.reason`, DEBT-UI-44, 52) | закрыто треками `dmg-ui-stories-channels` и `school-stories-form`; DEBT-UI-44, 52 сняты |
| `dmg-ui-naming` | что дописать в `naming.md` `dmg-core`: `.fixture.ts`, грань теста, тест темы, `.const.ts` | `dmg-core` `reference/naming.md` §4, `14a82ec` |
| `dmg-ui-naming` | мост-приоритет в `common.md`, оговорка «Кандидат в чистку тестов» в `conductor-implement` | уже сняты |
| `school-stories-form` | критерии «сторис или экран» — предложение пакету (Р-8) | закрыто D-UI-119 и концептом `dmg-ui` п. 6–7 (трек `dmg-ui-layout`); в роли — правило «Сторис или экран» |
| `school-stories-form` | форма `.graph.ts` оболочки канала (класс `OpenSchoolBotGraph`, а не `GraphApp`) | открыто — `dmg-ui` `discussion.md` «Форма `.graph.ts` в оболочке канала» |
| `dmg-core-axes` | шов удалённого модуля (A по таймауту) | в долге — DEBT-5 `dmg-core` |
| `dmg-ui-layout` | кандидаты в машинную проверку (взаимность пометок, CODE-04 с `@see`, пути в код-спанах, `TrackReferenceScanner`, якоря `D-UI-N`) | `dmg-ui` `discussion.md` «Кандидаты в машинную проверку документов и кода»; `ModuleSpecifiers` — DEBT-UI-61 |
| `u7-layout` | теги пакетов `a367033`, `038fe42` | перекрыты выпусками `dmg-core` `v0.9.0`, `dmg-ui` `v0.7.0` |

## Процесс

- Шаг «Хвосты приёмки» — в `workflow.md` («Завершение трека», п. 5); строки — в скиле `conductor-implement` §3.0 п. 7, Автопилоте п. 8 (`~/.pi/agent/AGENTS.md`, вне репо) и `conductor-docs` («Архив треков»).
- Пятое место хвоста — `discussion.md` пакета (идея без решения и без долга); у `dmg-core` файл заведён.
- Сделанное по хвостам — в `summary-tails.md` трека; архив трека — `spec.md`, `summary.md`, `summary-tails.md`.

## Осталось

- **Push u7-school** — с релизом.
- **Ручные проверки примеров `dmg-ui`** (трек `dmg-ui-stories-channels`): Ж1 — поднимает ли начальный фокус экранную клавиатуру на телефоне (D-UI-115); Ж8 — Telegram вручную. Нужен телефон и живой клиент — за Нурболатом.
- **Spec трека `courses-dmg-ui`** (`conductor/tracks/courses-dmg-ui_20261126/spec.md`, параллельная сессия) называет пакеты `v0.7.0`/`v0.9.0` — теперь `v0.7.1`/`v0.9.1`, патчи без слома; поправит его сессия.
