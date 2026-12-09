# Решения Ф6 · app

Тестов до → после: 123 → 121 (`CI=true bun test ./frontend/app`; строки `it.each` считаются отдельно). Изменены `study-status-lines.test.ts` (9 `it` → 7 `it`) и `progress-bar.test.ts` (строка таблицы переписана). Остальные 9 файлов — помощники, свой уровень пирамиды, без изменений. `testing.ts` и тест-киты не тронуты.

Как мерил: «падает до» — старые файлы из `HEAD` рядом как `_old_*.test.ts` (удалены после прогона); мутации файлов `frontend/app/src/*.ts` — под `flock /tmp/claude-1000/tau7-f6-mutation.lock`.

Якоря (`summary.md` § «Якоря», отчёты streams-b и learning) — `page-window.test.ts` «номер за концом — последняя страница и её окно», `study-record-states.test.ts` «закрытая запись %s — состояние %s» и «учится, признак домена %s», `study-status.test.ts` (`NO_STATUS`), `study-status-lines.test.ts` (строки слов итога, ухода и положения), `list-place.test.ts` — не тронуты. Перед правкой проверен grep по `summary.md` и `inventory/f6/decisions-*.md`: удалённые тесты там не названы.

## Мутации
| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| A1 | `study-status-lines.ts`: `if (lastActivity !== undefined)` → `if (true)` | 20 (все строки, где занятия нет, и «занятия не было — строки нет») | 18 (те же строки таблиц без «занятия не было») |
| A2 | `study-status-lines.ts`: «⚠️ Темп ниже, чем у группы» → «⚠️ Отстаёт от группы» | 2 (строка `slowPace` и «слова мягкие…») | 1 (строка `slowPace`) |
| A3 | `progress-bar.ts`: `percent` — `Math.round` → `Math.floor` | 0 | 1 («процент пройденного: 2 из 3 — 67%») |
| A4 | `level-title.ts`: ветка `keepStatusMark: true` отключена (проверка пробела) | в `frontend/app` — 0 | в `frontend/app` — 0; падает `frontend/courses/logic/src/shared/catalog-title.test.ts` (2 `it` «значок статуса остаётся») |

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква мутации) / почему не нужно |
|---|---|---|---|
| `study-status-lines.test.ts`: «слова мягкие: ни «отстаёт», ни «критическое»» | Б-15 | «в строках нет слов…» | не нужно: сами слова проверяют строки «строка положения учёбы» (`pause`, `slowPace`, `longPause`); A2 — замена слова роняет строку, а не отрицание |
| `study-status-lines.test.ts`: «занятия не было — строки нет» | Б-6 | `lastActivity === undefined` | все строки таблиц «строка итога», «положения учёбы» и «причина ухода» подают `lastActivity = undefined`; A1 |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `progress-bar.test.ts`: `it.each` «процент пройденного», строка `[3, 4, 75]` | → `[2, 3, 67]` | 3/4 и 3/5 — один класс (точное деление), округление дробного процента ничем не проверялось (A3 не падала до) |

## Новые якоря (тесты, названные в «где покрыто»)
| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `frontend/app/src/study-status-lines.test.ts`: строки «строка положения учёбы» | удалённый «слова мягкие» (A2) |
| `frontend/app/src/progress-bar.test.ts`: «процент пройденного: 2 из 3 — 67%» | — |

Ссылок на тесты, удаляемые в этой же фазе, нет.

## Дыры, дубли вне границ, сомнения
- Дыра: `ProgramTitle.fit` — тонкая обёртка `LevelTitle.fit` без собственного теста (стиль программы проверен через `clean` и `numbered`); падение обёртки поймает вызывающий. Не дыра по содержанию, фиксирую для сведения.
- Дыра: `StreamStatusMarks` (`frontend/app/src/stream-status.ts`) не имеет теста (уже отмечено в `decisions-streams-a.md`), `visible.ts`, `index.ts` — тоже без тестов (объявления/реэкспорт).
- Дубль вне границ: нет. Ветка `keepStatusMark: true` `LevelTitle` проверена только в `frontend/courses/logic/src/shared/catalog-title.test.ts` (A4) — тест `level-title.test.ts` её не покрывает; ссылка на соседний модуль — для ревью.
- Сомнение: `study-status.test.ts` `NO_STATUS` (7 строк состояний → `{}`) — по Б-6 один класс входа (`state !== studying/programDone`); оставлено целиком, так как это якорь learning (`summary.md`).
