# Разметка Ф7 · `runners/assembly`, `scripts/`, `authoring/`

Вид — по гайду вида и пирамиде (`dmg-core` `testing.md` § 3 «Сборка приложения», § 5). Признаки (`Б-n`) — `test-strategy.md` § 6.1; вердикты `scripts/` — `inventory/c-arch-checks.md` «(б)» и `test-strategy.md` § 3.3 (решены человеком, не пересматриваются, а размечаются).

Счёт `it` — объявления (`test`/`it`, `it.each` за одну строку `tests-raw.txt`): 370 в 49 файлах. Исполненных тестов больше — 466: `it.each`/цикл разворачиваются (`scripts/agent-gate` 30→39, `scripts/doc-links` 22→35, `scripts/legacy-ui-import-scanner` 5→26, `scripts/ui-code-scanner` 9→11, `scripts/lint-rules` 1→44, `runners/assembly/tests/u7-app.oplog` 12→20). Ниже в таблицах `стр` — строка объявления из `tests-raw.txt`.

## 1. Сводка

| # | Файл | вид | `it` | оставить | массово (§ 2) | суждение (§ 3 / § 4) |
|---|---|---|---|---|---|---|
| 1 | `runners/assembly/src/now.test.ts` | класс сборки (часы) | 1 | 0 | 0 | 1 |
| 2 | `runners/assembly/src/console-logger.test.ts` | класс сборки (логгер) | 2 | 2 | 0 | 0 |
| 3 | `runners/assembly/src/clock-offset.test.ts` | класс сборки (часы) | 4 | 4 | 0 | 0 |
| 4 | `runners/assembly/src/logger.test.ts` | класс сборки (логгер) | 3 | 3 | 0 | 0 |
| 5 | `runners/assembly/src/data-layout.test.ts` | класс сборки (раскладка данных) | 5 | 2 | 0 | 3 |
| 6 | `runners/assembly/src/infra/data-dir-audit.test.ts` | класс сборки (аудит данных) | 6 | 4 | 0 | 2 |
| 7 | `runners/assembly/src/infra/file-replay-store.test.ts` | класс сборки (хранилище) | 18 | 16 | 0 | 2 |
| 8 | `runners/assembly/src/infra/job-run-json-repo.test.ts` | класс сборки (хранилище) | 10 | 9 | 0 | 1 |
| 9 | `runners/assembly/src/school/school-roster.test.ts` | класс сборки (школа) | 7 | 7 | 0 | 0 |
| 10 | `runners/assembly/src/school/school.test.ts` | класс сборки (школа) | 6 | 2 | 0 | 4 |
| 11 | `runners/assembly/src/u7-caller-resolver.school.test.ts` | класс сборки (резолвер) | 2 | 0 | 0 | 2 |
| 12 | `runners/assembly/src/u7-caller-resolver.test.ts` | класс сборки (резолвер) | 11 | 11 | 0 | 0 |
| 13 | `runners/assembly/tests/u7-app.test.ts` | сборка | 17 | 8 | 0 | 9 (§ 4) |
| 14 | `runners/assembly/tests/u7-app.student.test.ts` | сборка | 12 | 0 | 0 | 12 (§ 4) |
| 15 | `runners/assembly/tests/u7-app.school.test.ts` | сборка | 8 | 6 | 0 | 2 (§ 4) |
| 16 | `runners/assembly/tests/u7-app.oplog.test.ts` | сборка (лог операций) | 12 | 2 | 0 | 10 (§ 4) |
| 17 | `scripts/agent-gate.test.ts` | инструмент | 30 | 25 | 1 | 4 |
| 18 | `scripts/agents-sync.test.ts` | инструмент | 20 | 17 | 1 | 2 |
| 19 | `scripts/agent-trails.test.ts` | инструмент | 5 | 4 | 0 | 1 |
| 20 | `scripts/arch-check.test.ts` | проверка арх. | 5 | 1 | 4 | 0 |
| 21 | `scripts/bot-only-commands.test.ts` | свойство графа (для скрипта) | 4 | 3 | 0 | 1 |
| 22 | `scripts/call-classifier.test.ts` | инструмент | 7 | 7 | 0 | 0 |
| 23 | `scripts/course-client.test.ts` | инструмент | 2 | 1 | 0 | 1 |
| 24 | `scripts/doc-links.test.ts` | инструмент-проверка | 22 | 16 | 0 | 6 |
| 25 | `scripts/domain-arch.test.ts` | проверка арх. | 9 | 4 | 5 | 0 |
| 26 | `scripts/graph-diff.test.ts` | инструмент миграции | 27 | 0 | 27 | 0 |
| 27 | `scripts/graph-id-set.test.ts` | инструмент | 2 | 2 | 0 | 0 |
| 28 | `scripts/legacy-ui-import-scanner.test.ts` | проверка арх. (D-OS-14) | 5 | 1 | 0 | 4 |
| 29 | `scripts/lint-rules.test.ts` | проверка арх. (линтер) | 1 | 1 | 0 | 0 |
| 30 | `scripts/mentor-role-scanner.test.ts` | проверка арх. (D-OS-12) | 11 | 11 | 0 | 0 |
| 31 | `scripts/open-school.graph.test.ts` | проверка графа | 3 | 0 | 3 | 0 |
| 32 | `scripts/oplog.test.ts` | инструмент | 4 | 2 | 0 | 2 |
| 33 | `scripts/pi-role.test.ts` | инструмент | 16 | 15 | 0 | 1 |
| 34 | `scripts/pm2-config.test.ts` | инструмент | 3 | 2 | 0 | 1 |
| 35 | `scripts/subagent-config.test.ts` | инструмент | 3 | 3 | 0 | 0 |
| 36 | `scripts/subagent-gate.test.ts` | инструмент | 8 | 6 | 0 | 2 |
| 37 | `scripts/trail-report.test.ts` | инструмент | 4 | 4 | 0 | 0 |
| 38 | `scripts/trail-summary.test.ts` | инструмент | 7 | 7 | 0 | 0 |
| 39 | `scripts/transcript-reader.test.ts` | инструмент | 13 | 13 | 0 | 0 |
| 40 | `scripts/ui-app-test-scanner.test.ts` | проверка арх. (TST-09) | 3 | 3 | 0 | 0 |
| 41 | `scripts/ui-code-scanner.test.ts` | проверка арх. (D-OS-7) | 9 | 7 | 0 | 2 |
| 42 | `scripts/ui-file-names.test.ts` | проверка арх. (NM-01) | 1 | 1 | 0 | 0 |
| 43 | `scripts/update-stream-snapshot.test.ts` | инструмент (данные) | 6 | 6 | 0 | 0 |
| 44 | `authoring/w3school/src/cli/args.test.ts` | authoring | 5 | 5 | 0 | 0 |
| 45 | `authoring/w3school/src/core/ai-service.test.ts` | authoring | 2 | 0 | 0 | 2 |
| 46 | `authoring/w3school/src/core/course-service.test.ts` | authoring | 3 | 2 | 0 | 1 |
| 47 | `authoring/w3school/src/core/enrichment-service.test.ts` | authoring | 1 | 1 | 0 | 0 |
| 48 | `authoring/w3school/src/core/markdown-converter.test.ts` | authoring | 3 | 3 | 0 | 0 |
| 49 | `authoring/w3school/src/core/sidebar-parser.test.ts` | authoring | 2 | 2 | 0 | 0 |
| | **Итого** | | **370** | **251** | **41** | **78** |

Якоря: `grep -n 'runners/assembly\|scripts/\|authoring/' summary.md` даёт строки 49–51, 811, 1549, 1925 — и все вне раздела «Якоря» (1721–1904). Подтверждено: тестов этих трёх каталогов в «Якорях» нет. Одна косвенная ссылка есть — `summary.md:1549` (охват `school-community.scode.test.ts`) называет `scripts/open-school.graph.test.ts` как держателя «чтений экрана»; см. § 5.

Строки 13–16 (четыре файла сборки) в § 3 перечислены полностью (каждый `it`: вид единицы и решение), связи и «покрыто где» — в § 4. Колонка «суждение» у них считает только `it` с признаком/сомнением, поэтому меньше числа строк § 3.

## 2. Массовые кандидаты — по признаку

Механическое, без поиска покрытия: вердикты Ф1 § 3.3, `Б-17`, `Б-12`, «ровно N». Всего 41 `it` (+1 инструмент).

### Ф1 § 3.3 `scripts/arch-check.test.ts` → повтор шага `arch:check` (1, 3), тавтология конфига (2), правило пакета UI-05 (5) — 4
- `scripts/arch-check.test.ts:19` «зарегистрированные приложения — без нарушений» — (1) полный повтор шага `arch:check`
- `scripts/arch-check.test.ts:26` «конфиг проверок берёт приложение из входа графа, вход для других — contract (D-45, D-97)» — (2) тавтология: `ARCH_APPS` против `OpenSchoolAppDef`
- `scripts/arch-check.test.ts:36` «репозиторий — без нарушений долга, кода UI, роли MENTOR (D-OS-12), тестов `*.ui-app.test.ts` (TST-09) и снятых путей старого UI (D-OS-14)» — (3) повтор шага на настоящем дереве (≈1,4 с)
- `scripts/arch-check.test.ts:61` «приложение без сторис — вход ведёт мимо его сторис, UI-05, код 1» — (5) правило `dmg-ui` на вручную собранном поставщике (TST-09)

### Ф1 § 3.3 `scripts/open-school.graph.test.ts` → копия снимка `docs:gen --check` (DOC-11) — 3
- `scripts/open-school.graph.test.ts:12` «bun run graph пишет граф с версией из package.json» — (1) вход тот же, что у `docs:gen --check`; версию `graph.json` никто не читает
- `scripts/open-school.graph.test.ts:47` «узлы набора, модуля, сторис, четырёх экранов, приложения и точки входа» — (2) копия `docs/state/openSchoolUi/school/*.md`, охват 1 модуль из 8
- `scripts/open-school.graph.test.ts:76` «reads — хаб к getUsersByIds, сведения — ни к чему, отзывы — к четырём UC» — (3) то же

### Ф1 § 3.3 `scripts/graph-diff.*` → инструмент одной миграции, заменён `git diff docs/state` — 27 (+ инструмент)
- `scripts/graph-diff.test.ts:91` «тот же граф — разницы нет»
- `scripts/graph-diff.test.ts:101` «порядок узлов и рёбер не важен»
- `scripts/graph-diff.test.ts:109` «изменённый ID узла — узел убран и добавлен, рёбра к нему тоже»
- `scripts/graph-diff.test.ts:131` «ребро другого вида между теми же узлами — убрано одно, добавлено другое»
- `scripts/graph-diff.test.ts:148` «ребро развёрнуто (from и to поменялись) — это другое ребро»
- `scripts/graph-diff.test.ts:164` «removed и added отсортированы независимо от порядка в файлах»
- `scripts/graph-diff.test.ts:195` «версии поставщиков и приложения — не различие»
- `scripts/graph-diff.test.ts:207` «props узлов и рёбер — не различие»
- `scripts/graph-diff.test.ts:218` «label, description, provider, visible узла и provider ребра — не различие»
- `scripts/graph-diff.test.ts:232` «kind узла при том же ID — не различие (сравнивается множество ID)»
- `scripts/graph-diff.test.ts:251` «добавлено ребро presents — без снятия различие»
- `scripts/graph-diff.test.ts:260` «добавлено ребро presents — с without presents разницы нет»
- `scripts/graph-diff.test.ts:268` «снятие применяется к обоим графам: presents пропал в новом — разницы нет»
- `scripts/graph-diff.test.ts:278` «несколько видов снимаются вместе»
- `scripts/graph-diff.test.ts:292` «снятие вида рёбер не трогает узлы»
- `scripts/graph-diff.test.ts:333` «граф сам с собой — код 0 и сводка: число узлов и рёбер»
- `scripts/graph-diff.test.ts:341` «изменённый ID узла — код 1, в выводе убранный и добавленный узел и рёбра»
- `scripts/graph-diff.test.ts:364` «добавлено ребро presents: без флага — код 1, с `--without presents` — код 0»
- `scripts/graph-diff.test.ts:380` «`--without` повторяется: снимаются все названные виды»
- `scripts/graph-diff.test.ts:391` «без аргументов — код 2 и подсказка использования»
- `scripts/graph-diff.test.ts:398` «один файл вместо двух — код 2»
- `scripts/graph-diff.test.ts:402` «`--without` без вида — код 2»
- `scripts/graph-diff.test.ts:406` «неизвестный флаг — код 2»
- `scripts/graph-diff.test.ts:413` «`--without`, за которым другой флаг — код 2»
- `scripts/graph-diff.test.ts:417` «файл не читается — код 2 и путь в сообщении»
- `scripts/graph-diff.test.ts:425` «файл не JSON — код 2»
- `scripts/graph-diff.test.ts:432` «JSON, но не граф (нет nodes или edges) — код 2»
- инструмент: `scripts/graph-diff.ts` — снимается вместе с тестом (импортирует только его тест, npm-скрипта нет, `D-OS-17` уже решил)

### Ф1 § 3.3 `scripts/domain-arch.test.ts` → раскладка из `.dmg/config.json` (2) и сцены `ArchChecker` пакета (3) — 5
- `scripts/domain-arch.test.ts:11` «каталоги слоёв — из gen `.dmg/config.json`» — копия конфига (Б-11)
- `scripts/domain-arch.test.ts:24` «каталоги слоёв фронта — из layers `.dmg/config.json`» — то же
- `scripts/domain-arch.test.ts:63` «ARC-13: слой chat-kit убран из layers конфига — нарушение про этот слой» — поведение `ArchChecker` (в пакете `unit-checker.test.ts`, `layer-map`)
- `scripts/domain-arch.test.ts:157` «ARC-14: реализация импортирует пакет, которого нет в её package.json» — то же
- `scripts/domain-arch.test.ts:163` «ARC-15: подпуть домена мимо exports — одна строка» — то же

### `Б-12` пустой вход → пустой результат без своей ветки — 2
- `scripts/agent-gate.test.ts:52` «пустой вывод — нет путей» — `parseStatus('')`: `split('\0').filter(t => t !== '')` без отдельной ветки на пустое
- `scripts/agents-sync.test.ts:193` «совпадение — расхождений нет» — `compareCopies` с равными картами: три пустых массива без отдельной ветки

### `Б-12` (спорные — вошли в § 3, не здесь)
`scripts/pi-role.test.ts:182` «без потомков — пусто» и `scripts/pi-role.test.ts:84` «пустой вывод — нули, без деления на ноль» — первый чистый Б-12, второй защищает деление на ноль (`hitRate`) и признаком не является. В § 2 оставлен только `182` — см. § 3.

### `Б-17` позитивный тест типа — 0
`grep -rn expectTypeOf runners/assembly scripts authoring --include=*.test.ts` — пусто.

### «ровно N» — 0
`grep -rn ровно runners/assembly scripts authoring --include=*.test.ts` — пусто. Ближайший случай («около 10 агрегатов») — `data-layout.test.ts:22/30/36`, разобран суждением (§ 3): три из ~15 путей, охват произвольный, но требование (бэкап по каталогу `streams/`) своим не заменяется.

## 3. Суждение — по файлам

Только `it` с признаком или сомнением — ниже по файлам. Для четырёх файлов сборки (`u7-app*.test.ts`) приведён **каждый** `it` (компактно: вид единицы и решение), а связь, дубль и «покрыто где» — в § 4.

### `runners/assembly/src/now.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 4 | spyOn(Shared, now) замораживает время | Б-10 | удалить | проверяет `Bun.spyOn`, а не код проекта; часы сборки держит `u7-app.test.ts:820` (запись oplog несёт замороженное время) |

### `runners/assembly/src/data-layout.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 22 | участники группы студентов — `streams/group-participants.json` | Б-11, охват произвольный | оставить, переписать инвариантом | требование «файл подкаталога `streams/` входит в бэкап» (`scripts/backup.sh`), но из ~15 агрегатов закреплены три; литерал против литерала |
| 30 | круг пересмотра выпускников — `streams/group-reviews.json` | Б-11 | то же | то же |
| 36 | нумератор потоков школы — `streams/stream-numerators.json` | Б-11 | то же | то же |

### `runners/assembly/src/infra/data-dir-audit.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 71 | ISO-строка в дате — ошибка записи: ловит остатки до миграции дат | Б-4 | слить в 47 | та же ветка `v.safeParse` отказа записи, что в 47; различие — какая схема агрегата не приняла значение, а схему держит тест модуля (`platform/domain/src/user/user/user.state.test.ts`) |
| 111 | ничего не пишет | Б-15 | оставить (спорно) | отсутствие записи у аудита — требование проекта «данные не трогаем» (`AGENTS.md`), но код не имеет пути записи вовсе: тест падает только при добавлении записи |

### `runners/assembly/src/infra/file-replay-store.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 116 | ответ переживает рестарт: новое хранилище над тем же каталогом | Б-6 | слить в 219 | 219 «после рестарта тот же вход получает ответ, другой — конфликт входа (сверка по хэшу)» — тот же сценарий рестарта плюс вторая ветка; своего класса входа у 116 нет |
| 175 | битый файл не старого формата остаётся | Б-6 | слить в 165 | 165 «битый файл пропускается и не мешает открытию» проверяет ту же ветку; 175 дописывает обратную сторону (файл не удаляется) |

### `runners/assembly/src/infra/job-run-json-repo.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 75 | set пишет в файл число формата `{ version: 1, lastRuns }` | Б-11 (спорно) | оставить | формат файла — единственный его держатель: смена `version` или формы `lastRuns` сломает совместимость с уже записанным `last-runs.json`, другого теста нет |

### `runners/assembly/src/school/school.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 5 | createSchool переносит timeZone из статики | Б-11 | удалить | `createSchool` разворачивает статику спредом, ветки нет: ожидание — та же константа; время зоны проверяет `u7-app.test.ts:104` (сборка берёт `schoolZone`) |
| 13 | createSchool собирает валидный объект School из статики и переданных групп | Б-7 | удалить | переписывает форму `School` (поля статики, `communityGroup`, `studentGroup`) — объявление, ветки нет |
| 56 | статика школы: организатор — тот же uuid, что единственный ментор | Б-11 | удалить | константа против константы (`U7_SCHOOL_STATIC.mentors` ↔ `.organizers`) |
| 60 | createSchool отдаёт организаторов, срок жизни темы 7 дней, срок пересмотра 6 месяцев, основание нумерации потоков 9 | Б-11 | удалить | четыре литерала против тех же литералов статики; соотношения (тема короче пересмотра) — не проверяются |

### `runners/assembly/src/u7-caller-resolver.school.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 53 | resolve: uuid из списка менторов — isSchoolMentor() true, без роли MENTOR в записи | Б-6 | удалить файл | то же, что `runners/assembly/src/u7-caller-resolver.test.ts:154` «роли школы — из переданного списка, оба входа» (ветки резолвера — не кандидаты, они остаются там); состав списка — `school-roster.test.ts:16` |
| 60 | resolve: roles MENTOR вне списка — isSchoolMentor() false, пустая выжимка | Б-6 | удалить файл | вторая половина той же ветки в `u7-caller-resolver.test.ts:154`; реального хранилища здесь не нужно — резолвер получает список готовым |

### `runners/assembly/tests/u7-app.test.ts`
| стр | it | признак | вероятное решение | основание | покрыто где (детали — § 4) |
|---|---|---|---|---|---|
| 104 | приложение собирается: школа и резолвер из окружения | порт сборки | оставить | — | единственный держатель «env → порты» |
| 114 | query-UC модуля (DMG) отвечает через apiApp | UC одного модуля | удалить | Б-4 | `backend/course/src/course.module.test.ts:47` |
| 127 | UC рецензий — в модуле DMG | объявление состава | удалить | Б-7 | снимок `docs/state/open-school/peer-review/index.md` |
| 160 | eventBus — шина DMG: конверт доходит до подписки | платформа | удалить | Б-9 | `dmg-core/src/app/uow/unit-of-work.test.ts` |
| 183 | UC пользователей — в модуле DMG | объявление состава | удалить | Б-7 | снимок `docs/state/open-school/user/index.md` |
| 194 | UC курса — в модуле DMG | объявление состава | удалить | Б-7 | снимок `docs/state/open-school/course/index.md` |
| 205 | UC wish исполняется через apiApp.dispatch | UC одного модуля | удалить | Б-4 | `backend/wish/src/wish.module.test.ts:68` |
| 216 | wish вызывает course через фасад: неизвестный курс — отказ | фасад `dependsOn` | оставить | — | единственная проверка фасада |
| 245 | команда с requestId через переданное хранилище | порт сборки | оставить | — | юнит порта — `src/infra/file-replay-store.test.ts`, проводка только здесь |
| 510 | четыре ребра событий студента → ER wish в одном тесте | Б-16 / Б-4 | переписать: один тест на `inviteWishers` | дубли `u7-app.student.test.ts:165` и `wish.module.test.ts:83` | `backend/wish/src/wish.module.test.ts:83` |
| 596 | порт тем: createStream → тема по названию, ссылка в потоке | порт сборки | оставить | — | ER-часть — `backend/stream/src/stream.module.test.ts:114` |
| 632 | completeStudent → кампания создана (лог) | ребро stream → peer-review | удалить | Б-4 | `backend/peer-review/src/peer-review.module.test.ts:94` |
| 746 | start() догоняет задания и обновляет историю прогонов | порт сборки | оставить | — | юнит хранилища — `src/infra/job-run-json-repo.test.ts` |
| 764 | stop() до старта: прогонов нет; после — start() снова возможен | порт сборки | оставить | — | — |
| 787 | конструктор планировщик не запускает | порт сборки (требование) | оставить | — | — |
| 820 | часы U7App следуют now(): oplog несёт замороженное время | порт сборки | оставить | — | — |
| 853 | rescheduleJobs после скачка часов: догон без истории | порт сборки | оставить | — | — |

### `runners/assembly/tests/u7-app.student.test.ts`
| стр | it | признак | вероятное решение | основание | покрыто где (детали — § 4) |
|---|---|---|---|---|---|
| 165 | enrollStudent → stream.student.enrolled → ER fulfillWish | ребро stream → wish | оставить | — | ER `backend/wish/src/wish/er/fulfill-wish.er.test.ts`; в smoke wish нет |
| 184 | completeStudent → stream.student.completed → ER createStudentCampaign | ребро stream → peer-review | удалить | Б-4 | `backend/peer-review/src/peer-review.module.test.ts:94` |
| 203 | startSession → completeStep последнего шага → programFinished и sessionClosed | UC одного модуля (stream) | удалить | Б-4 | `backend/stream/src/student/uc/complete-step.uc.test.ts:75` |
| 264 | таймер занятия: 44 минуты тихо, на 60-й Job sessionSweep закрывает | UC одного модуля (Job) | удалить | Б-4 | `backend/stream/src/student/job/session-sweep.job.test.ts:44` |
| 316 | completeStudent(unfinished) → ER createStudentCampaign | ветка ребра 184 | удалить (слить в 184) | Б-4/Б-6 | `create-student-campaign.er.test.ts` («never_started») |
| 345 | dropStudent → stream.student.abandoned → ER createStudentCampaign | второе ребро той же пары | удалить | Б-4 | `create-student-campaign.er.test.ts` («ушёл»); снимок `subscribe` peer-review |
| 417 | неверное слово — wrong_key, счёт попыток в файле | UC одного модуля (stream) | удалить | Б-4 | `backend/stream/src/student/uc/enroll-student.uc.test.ts` |
| 432 | повтор запроса с тем же requestId — сохранённый ответ | порт сборки (ReplayStore) | оставить | — | юнит `src/infra/file-replay-store.test.ts:48` |
| 443 | ещё одно неверное слово — блокировка, STUDENT_TOO_MANY_ATTEMPTS | правило домена | удалить | Б-4 | `enroll-student.uc.test.ts` |
| 502 | заявка → approveEnrollmentRequest → ER fulfillWish | ребро + UC | переписать: только ребро `requestApproved` → `fulfillWish` | UC-часть — `approve-enrollment-request.uc.test.ts` | ER `fulfill-wish.er.test.ts` |
| 585 | markAbandoned → reinstateStudent: запись active, группа | UC одного модуля (stream) | удалить | Б-4 | `backend/stream/src/student/uc/reinstate-student.uc.test.ts`; `platform/domain/src/stream/student/student-reinstatement.dcs.test.ts` |
| 709 | «ушёл» → вернулся → «завершил»: кампании отзывов | сценарий ER peer-review | удалить | Б-4 | `backend/peer-review/src/review-campaign/er/close-left-campaign.er.test.ts` |

### `runners/assembly/tests/u7-app.school.test.ts`
| стр | it | признак | вероятное решение | основание | покрыто где (детали — § 4) |
|---|---|---|---|---|---|
| 125 | выход из группы: ментор и организатор — одно сообщение | UC одного модуля (stream) | удалить | Б-4 | `backend/stream/src/stream/uc/list-stream-group-recipients.uc.test.ts:39` |
| 162 | порт school переопределяет менторов и организаторов | порт сборки | оставить | — | проводка в `SchoolRoster`; ветка `createSchool` — `src/school/school.test.ts:32` |
| 169 | порт задан частично — второй список из статики | порт сборки (ветка `??`) | оставить | — | — |
| 176 | production без порта — статичные списки | порт сборки | оставить | — | — |
| 186 | production с портом school — исключение сборки | порт сборки (страж) | оставить | — | единственная проверка отказа (`u7-app.ts:109`) |
| 196 | окружение списков не задаёт: `mentors` env игнорируется | порт сборки (граница) | оставить | — | — |
| 206 | TestU7App без списков — тестовая школа | тест-кит | удалить | Б-10 | потребление — `runners/u7-bot/tests/helpers/test-app.ts` |
| 213 | TestU7App со списками мира — списки мира | тест-кит | удалить | Б-10 | то же |

### `runners/assembly/tests/u7-app.oplog.test.ts`
| стр | it | признак | вероятное решение | основание | покрыто где (детали — § 4) |
|---|---|---|---|---|---|
| 410 | лог не пуст: записаны все прогнанные операции | платформа + список операций | переписать в один тест «прогон пишет лог» | список 10 операций — объявление (Б-7) | `dmg-core/src/app/oplog/jsonl-operation-log.test.ts` |
| 428 | отказ registerGuest (TELEGRAM_ID_TAKEN) в логе есть | платформа | удалить | Б-9 | `jsonl-operation-log.test.ts` |
| 438 | операции прогона успешны (кроме повтора регистрации) | некролог сценария | удалить | Б-15 | падение операции поймает её UC-тест |
| 445 | `test.each` — в строках JSONL нет кодового слова (3 значения) | платформа (`F.sensitive`) | удалить | Б-9 | `dmg-core/src/app/oplog/record-mask.test.ts`, `kernel/schema/sensitive-mask.test.ts` |
| 453 | вход enrollStudent: enrollmentKey — '[redacted]' | платформа | удалить | Б-9 | то же; дубль 445 |
| 463 | `test.each` — открытые данные остаются | платформа (D-124) | удалить | Б-9 | `record-mask.test.ts` |
| 497 | пять записей answer: q1 выбор и уточнение, q2, q3 | UC одного модуля (questionnaire) | удалить | Б-4 | `backend/questionnaire/src/questionnaire.module.test.ts:48`, `.../uc/answer.uc.test.ts` |
| 501 | `test.each` — те же записи answer | UC одного модуля | удалить | Б-4 | то же |
| 509 | помеченный ответ в changes: код и текст — '[redacted]' | платформа (маска `changes`) | удалить | Б-9 | `record-mask.test.ts` |
| 524 | вход answer помеченного вопроса открыт (q_c8q6oo6gon, A) | платформа | удалить | Б-9 | `record-mask.test.ts` |
| 531 | код ответа и текст уточнения q1 открыты в changes | платформа | удалить | Б-9 | `record-mask.test.ts` |
| 556 | retainDays: 90 — файл старше 90 дней удаляется | порт сборки (настройка) | оставить | — | единственное место сверки `retainDays` сборки |

### `scripts/agent-gate.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 214 | одновременно — не больше jobs проверок, запускаются все | Б-23 | оставить (дешевле) | пять подставных прогонов по 5 мс при `jobs = 2` — ≈15 мс; параллелизм своего кода `runGate`, переносить некуда |
| 235 | по умолчанию — DEFAULT_JOBS | Б-6 | слить в 243 | `gateJobs({})` и `gateJobs({AGENT_GATE_JOBS:'0'})` — одна ветка «значение не задано или негодно → `DEFAULT_JOBS`»; 243 шире (0 и «много») |
| 275 | `test.each` «%s — подсказка про dmg-data-keeper» (6 путей) | Б-6 (частично) | сократить до 4 | `DATA_FILE_RE` различает 4 ветки (`state.ts`, `.repo.ts`, `-repo.ts`, `content-snapshot*.ts`); `wish/state.ts` повторяет `stream.state.ts`, `user-json-repo.ts` повторяет `wish.json-repo.ts` |
| 286 | `test.each` «%s — без подсказки» (5 путей) | Б-6 (частично) | сократить до 3 | три пути из пяти — одно исключение `!p.endsWith('.test.ts')`; `.md` и `.uc.ts` — «не совпало с регуляркой» (одна ветка) |

### `scripts/agents-sync.test.ts`
| стр | it | признак | вероятное решение | основание | покрыто где |
|---|---|---|---|---|---|
| 46 | Claude Code: инструменты в его именах, модель claude, метка проекта, общий блок | Б-9 (повтор `Role.render`) | переписать: сверять только метку и общий блок, остальное — пакет | `Role.render('claude')` держит `node_modules/dmg-core/src/cli/role.test.ts:70`; своего у `buildCopies` — env и текст метки | — |
| 66 | pi: инструменты как есть, модель pi | Б-9 | удалить | `Role.render('pi')` — `node_modules/dmg-core/src/cli/role.test.ts:91`; своего кода в тесте нет | — |

### `scripts/agent-trails.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 132 | ничего не пишет: дерево каталога до и после прогона одинаково | Б-15 | оставить | инструмент запускается на живом `~/.claude/projects`; отсутствие записи — требование (`agent-trails` только читает), снимок дерева ловит появившийся файл |

### `scripts/bot-only-commands.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 22 | completeStream — 🏁, сообщение в тему и предупреждения выпускникам | Б-6 | слить в 16 | тот же путь «событие команды само в списке событий бота» (`botEventOf` — прямой хит), что в 16; замыкание по реакциям проверяет 28, отрицание — 34 |

### `scripts/course-client.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 34 | info и debug молчат | Б-15 | оставить | «молчит» — требование `silent`-режима скриптов (`_course-client.ts`), не выразимое типом; ветка `noop` есть |

### `scripts/doc-links.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 84 | ограда с отступом пункта списка открывает блок кода | Б-6 | слить в 69 | отступ — `\s*` в `FENCE`, отдельной ветки нет; 69 уже проверяет открытие/закрытие и «короткая и чужая ограда не закрывают» |
| 93 | блок кода ``` не проверяется | Б-6 | слить в 69 | та же ветка открытия/закрытия; текст после закрытия проверен в 69 (ссылка на несуществующий файл на строке 6 фикстуры) |
| 128 | суффиксы `:строка`, `:строка-строка` и `#якорь` отрезаются | Б-6 | слить в 124 | то же место `LINE_SUFFIX` + `[#].*$`; 124 «`:строка:колонка` отрезается целиком» шире |
| 193 | `it.each` — «пути в кавычках — на момент записи или план, не проверяются» (3 пути) | не Б-6, проверено | оставить как есть | три параметра — три из четырёх альтернатив `HISTORY` (`docs/decisions.md$`, `docs/research/`, `roadmap/`); четвёртая (`conductor/tracks/`) — 185 |
| 205 | `it.each` «%s — проверяется» (5 путей) | Б-6 (частично) | сократить до 3 | различаются две ветки первой регулярки (`.md$`, `llms.txt$`) и не-исключённость; `docs/index.md` и `.claude/skills/x/SKILL.md` для кода неразличимы |
| 215 | `it.each` «%s — не проверяется» (8 путей) | дыра охвата, Б-6 | дописать 3 параметра | 8 параметров = шесть веток исключения (`conductor/archive/`, `docs/state/`, `.claude/agents/`, `.pi/agents/`, `.agents-core/(roles/)?dmg-`, `.pi/skills/dmg-`) + `CHANGELOG.md` + «не `.md`»; три альтернативы той же регулярки (`node_modules/`, `data/`, `authoring/w3school/`) не проверены ничем |

### `scripts/legacy-ui-import-scanner.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 28 | `it.each` «%s — нарушение D-OS-14 на своей строке» (16 форм) | Б-3 | переписать: цели оставить, формы — в тест `ImportTargets` | формы импорта (статический, динамический, побочный, `export * from`, `export {} from`, многострочный) разбирает общий `scripts/import-targets.ts`, у него **нет своего теста**; их же проверяет `scripts/ui-code-scanner.test.ts:59` |
| 83 | многострочный import — номер строки у from | Б-3 | удалить | то же поведение `ImportTargets.importsOf` (номер строки у спецификатора), дубль `scripts/ui-code-scanner.test.ts:59` |
| 107 | `it.each` «%s — чисто» (7 случаев) | Б-3 | переписать (2 из 7) | «живой `shared/markdown` из scripts», «`platform/core` вне раннера», «`abridged` — не токен bridge» — про резолвинг спецификатора (`ImportTargets.target`/`byName`), место — тест `ImportTargets`; специфично для D-OS-14: `some-bridge`, `update-dispatcher`, `markdown-validator`, `dmg-ui` |
| 135 | путь в строке и комментарии без импорта — чисто | Б-15 (спорно) | оставить | «комментарий без импорта не нарушение» — защита от ложного срабатывания на тексте, а не от отсутствия: ловит регрессию «сканер стал искать подстроку, а не цель» |

### `scripts/oplog.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 67 | `--json`: исходные записи построчно | Б-9 | удалить | флаг передаётся пакетному CLI как есть; формат вывода держит `node_modules/dmg-core/src/cli/main-oplog.test.ts` и `app/oplog/operation-log-feed.test.ts` |
| 86 | нет каталога лога — код 2 и сообщение | Б-9 | удалить | сообщение и код даёт `dmg-core oplog` при отсутствии каталога (`main-oplog.test.ts`); скрипт свой `DB_DIR` только подставляет |

### `scripts/pi-role.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 182 | без потомков — пусто | Б-12 | удалить | `descendants` на одном узле: обход не находит детей, отдельной ветки нет; глубину, порядок и чужие ветки держит 167 |

### `scripts/pm2-config.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 29 | запуск с `--env production` — production | Б-11 | слить в 25 | `env_production?.NODE_ENV ?? env?.NODE_ENV` — при `env.NODE_ENV = production` (25) выражение истинно всегда; своего входа у теста нет |

### `scripts/subagent-gate.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 21 | matcher хука SubagentStop в `.claude/settings.json` — те же роли | Б-7 (спорно) | оставить | сверка двух файлов (`GATED_AGENTS` ↔ `.claude/settings.json`), другого держателя нет: рассинхрон гасит гейт молча |
| 54 | пропуск — ответ и причина пропуска, не ошибка | Б-6 | слить в 42 | один и тот же код `code === 0`; отличие только в тексте stdout, ветвление по коду 0/2/1 уже покрыто 42, 65, 80 |

### `scripts/ui-code-scanner.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 59 | многострочный import и export from разбираются: номер строки — у спецификатора | Б-3 | переписать в тест `ImportTargets` | разбор импорта — общий `scripts/import-targets.ts`; сейчас проверен дважды (здесь и `legacy-ui-import-scanner.test.ts:83`) и ни разу напрямую |
| 151 | `${path}: MdText, init(resolve, поле x!:, AsyncLocalStorage — по строке` (цикл по 3 зонам) | Б-6 (спорно) | оставить | три зоны — три ветки выбора зоны (канал, описание, фронт) при одинаковых текстовых запретах; имя теста генерируется, поэтому `tests-raw.txt` видит одну строку. Дописать зону `frontend/app/src` (П3, вопрос Ф1) — не в этом треке |

### `authoring/w3school/src/core/ai-service.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 28 | should call DeepSeek API and return summary | Б-11 | удалить | ожидание — то, что вернул `mock.module('openai')`: проверяется мок, не код; собственное — только имя модели и сборка промпта, их в тесте нет |
| 35 | should handle API errors | Б-11 | удалить | то же: переопределённый мок бросает, ассерт — факт броска; проброс ошибки платформы (`Б-9`) |

### `authoring/w3school/src/core/course-service.test.ts`
| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| 57 | should parse course and generate output | Б-6 | слить в 35 | 35 уже вызывает `service.parseCourse('html')` и читает результат; 57 проверяет наличие тех же двух файлов; вдобавок оба пишут в каталог пакета (`test-w3s-data/`, `test-output/`) — § 5 |

## 4. Сборка: связи модулей

Уровень «связь» = ребро «событие → ER» между модулями или вызов через фасад по `dependsOn`; «порт сборки» = свой код сборки (окружение, резолвер, часы, планировщик, слот порта, хранилище отсева); «UC одного модуля» = поведение внутри одного модуля — держит smoke `backend/<m>/src/*.module.test.ts` или тест UC/ER/Job самого модуля.

### `runners/assembly/tests/u7-app.test.ts`
| u7-app | связь | другой тест той же связи / покрыто где | решение |
|---|---|---|---|
| 104 «приложение собирается: школа и резолвер из окружения» | порт сборки (env → school, roster, resolver) | частично `u7-app.school.test.ts:162` (списки) | оставить — единственный держатель «env даёт порты» |
| 114 «query-UC модуля (DMG) отвечает через apiApp» | UC одного модуля (course) | `backend/course/src/course.module.test.ts:47` «dispatch: getCourse гостем читает курс с диска» | удалить (Б-4) |
| 127 «UC рецензий — в модуле DMG» | объявление состава модуля | снимок `docs/state/open-school/peer-review/index.md` (DOC-11) | удалить (Б-7) |
| 160 «eventBus — шина DMG: конверт доходит до подписки по Def» | платформа (фреймворк) | `node_modules/dmg-core/src/app/uow/unit-of-work.test.ts`, `reaction-from-def.test.ts` | удалить (Б-9) |
| 183 «UC пользователей — в модуле DMG» | объявление состава | снимок `docs/state/open-school/user/index.md` | удалить (Б-7) |
| 194 «UC курса — в модуле DMG» | объявление состава | снимок `docs/state/open-school/course/index.md` | удалить (Б-7) |
| 205 «UC wish исполняется через apiApp.dispatch» | UC одного модуля (wish) | `backend/wish/src/wish.module.test.ts:68` | удалить (Б-4) |
| 216 «wish вызывает course через фасад по dependsOn: неизвестный курс — отказ» | фасад `dependsOn` wish → course | — | оставить: единственная проверка фасада |
| 245 «команда с requestId клиента идёт через переданное хранилище» | порт сборки (ReplayStore) | юнит порта — `src/infra/file-replay-store.test.ts` (сам класс), но не проводка | оставить |
| 510 «enrollStudent, createStream, startQuestionnaire, answer/abandon → fulfillWish, inviteWishers, confirmWish, abandonWish» | четыре ребра «событие → ER wish» сразу | `backend/wish/src/wish.module.test.ts:83` (questionnaire.completed → confirmWish); ER-тесты `backend/wish/src/wish/er/*.test.ts`; `enrollStudent → fulfillWish` — `u7-app.student.test.ts:165` | переписать в один тест на одно ребро, которого нет в smoke (`inviteWishers`); остальные три удалить |
| 596 «порт привязан к слоту: createStream → тема создана по названию потока, ссылка записана в поток» | порт сборки (слот тем Telegram) | ER-часть — `backend/stream/src/stream.module.test.ts:114`, ER-тест `create-stream-topic.er.test.ts`; слот — только здесь | оставить |
| 632 «реакция исполняется (в логе операций); кампания по потоку создана» | ребро stream.student.completed → ER peer-review | `backend/peer-review/src/peer-review.module.test.ts:94` «subscribe: student.completed на шине — кампания записана на диске» | удалить (Б-4) |
| 746 «start() запускает упущенные задания модулей и обновляет историю прогонов» | порт сборки (планировщик + `JobRunJsonRepo`) | юнит хранилища — `src/infra/job-run-json-repo.test.ts` | оставить |
| 764 «stop() до стартовой задержки: прогонов нет; после stop() start() снова возможен» | порт сборки (планировщик) | — | оставить |
| 787 «конструктор планировщик не запускает» | порт сборки (ленивость старта) | — | оставить (требование: задания стартуют только из `start()`) |
| 820 «часы U7App следуют now(): запись oplog несёт замороженное время» | порт сборки (часы) | — | оставить: единственная сквозная проверка `ClockOffset` + `Shared.now` в сборке |
| 853 «rescheduleJobs: задания без истории считают от момента до перевода и догоняются после скачка часов» | порт сборки (часы × планировщик) | — | оставить |

### `runners/assembly/tests/u7-app.student.test.ts`
| u7-app | связь | другой тест той же связи / покрыто где | решение |
|---|---|---|---|
| 165 «enrollStudent → stream.student.enrolled → ER fulfillWish (wish)» | ребро stream → ER wish (`fulfillWish`) | ER-тест `backend/wish/src/wish/er/fulfill-wish.er.test.ts`; в smoke wish нет (там questionnaire.completed) | оставить: единственная проводка этого ребра в сборке |
| 184 «completeStudent → stream.student.completed → ER createStudentCampaign (peer-review)» | ребро stream → ER peer-review | `backend/peer-review/src/peer-review.module.test.ts:94` | удалить (Б-4) |
| 203 «startSession → completeStep последнего шага → programFinished и sessionClosed на шине (по одному разу); повтор шага второго события не даёт» | UC одного модуля (stream, `completeStep`) | `backend/stream/src/student/uc/complete-step.uc.test.ts:75` (дословно тот же сценарий: «по одному разу, занятие закрыто») | удалить (Б-4) |
| 264 «таймер занятия на подставных часах: за 44 минуты тихо, на 60-й Job sessionSweep закрывает занятие и публикует sessionTimedOut» | UC одного модуля (stream Job) | `backend/stream/src/student/job/session-sweep.job.test.ts:44` и соседние | удалить (Б-4) |
| 316 «completeStudent(unfinished) → stream.student.completed → ER createStudentCampaign (peer-review)» | то же ребро, что 184 (ветка `never_started`) | `backend/peer-review/src/review-campaign/er/create-student-campaign.er.test.ts` («never_started») | слить в 184 → далее 184 удаляется вместе с 316 (ребро держит smoke) |
| 345 «dropStudent → stream.student.abandoned → ER createStudentCampaign (peer-review)» | ребро stream.student.abandoned → ER peer-review | `create-student-campaign.er.test.ts` («ушёл»), снимок `subscribe` в `docs/state/open-school/peer-review/` | удалить (Б-4): ребро этой пары уже держит smoke одним событием, второе — ветка ER |
| 417 «неверное слово — wrong_key с остатком 2; в файле одна запись пары со счётом 1, слова нет» | UC одного модуля (stream, `enrollStudent`) | `backend/stream/src/student/uc/enroll-student.uc.test.ts` (wrong_key, счёт попыток, файл попыток) | удалить (Б-4) |
| 432 «повтор запроса с тем же requestId — сохранённый ответ, счёт не удваивается» | порт сборки (ReplayStore) × UC | юнит `src/infra/file-replay-store.test.ts:48` (та же ветка «повтор получает копию ответа») | оставить: проверяется проводка порта в сборке, не класс |
| 443 «ещё одно неверное слово — блокировка; следующая попытка — STUDENT_TOO_MANY_ATTEMPTS, студента нет» | правило домена (stream) | `enroll-student.uc.test.ts` (`STUDENT_TOO_MANY_ATTEMPTS`) | удалить (Б-4) |
| 502 «enrollStudent в идущий поток → заявка; approveEnrollmentRequest ментора → requestApproved → ER fulfillWish: желание fulfilled» | ребро stream.enrollment.requestApproved → ER wish | ER `fulfill-wish.er.test.ts`; UC `approve-enrollment-request.uc.test.ts` | переписать: оставить только ребро (`requestApproved` → `fulfillWish`), UC-часть убрать |
| 585 «markAbandoned → reinstateStudent: запись active, основание studying (ссылка в группу), состав потока показывает active» | UC одного модуля (stream, `reinstateStudent`) | `backend/stream/src/student/uc/reinstate-student.uc.test.ts`; домен `platform/domain/src/stream/student/student-reinstatement.dcs.test.ts` | удалить (Б-4) |
| 709 «markAbandoned → reinstateStudent → completeStudent: «ушёл» закрыта в момент возврата, затем «завершил» с соучениками» | цепочка ER peer-review (`close-left-campaign` → `create-student-campaign`) | `backend/peer-review/src/review-campaign/er/close-left-campaign.er.test.ts` (««завершил» и «ушёл» одной пары — закрывается только «ушёл»») | удалить (Б-4): это сценарий ER, а не связь сборки |

### `runners/assembly/tests/u7-app.school.test.ts`
| u7-app | связь | другой тест той же связи / покрыто где | решение |
|---|---|---|---|
| 125 «выход из группы: человек и ментор потока, и организатор — одно сообщение» | UC одного модуля (stream, `ListStreamGroupRecipients`) | `backend/stream/src/stream/uc/list-stream-group-recipients.uc.test.ts:39` «в получателях организаторы из school и ментор потока» | удалить (Б-4); «без повторов» — свойство самого списка, проверяется там же равенством массива |
| 162 «порт school переопределяет менторов и организаторов» | порт сборки (списки школы) | `src/school/school.test.ts:32` (переопределение менторов в `createSchool`) | оставить: здесь проводка порта в `SchoolRoster` |
| 169 «порт задан частично — второй список остаётся из статики школы» | порт сборки (ветка `??`) | — | оставить |
| 176 «production без порта — статичные списки школы» | порт сборки | — | оставить |
| 186 «production с портом school — исключение сборки» | порт сборки (страж) | — | оставить: единственная проверка отказа |
| 196 «окружение списков не задаёт: поле `mentors` окружения игнорируется» | порт сборки (граница env) | — | оставить: требование «списки задаёт сборка, не env» (`u7-app.ts:109`) |
| 206 «TestU7App без списков — тестовая школа» | тест-кит (Б-10) | потребление — `runners/u7-bot/tests/helpers/test-app.ts`, `tests/u7-app.school.test.ts:213` | удалить (Б-10) |
| 213 «TestU7App со списками мира — списки мира» | тест-кит (Б-10) | то же | удалить (Б-10) |

### `runners/assembly/tests/u7-app.oplog.test.ts`
Один прогон приложения в `beforeAll`, далее чтение `${DB_DIR}/oplog` (каталог временный — защита `DB_DIR` сохраняется).

| u7-app | связь | другой тест той же связи / покрыто где | решение |
|---|---|---|---|
| 410 «лог не пуст: записаны все прогнанные операции» | платформа (журнал операций) + список 10 операций = объявление | `node_modules/dmg-core/src/app/oplog/jsonl-operation-log.test.ts`; в сборке — этот единственный прогон | переписать в один тест: «прогон пишет лог» по одной операции + 556 (удержание) |
| 428 «отказ registerGuest (TELEGRAM_ID_TAKEN) в логе есть» | платформа (отказ тоже пишется) | `jsonl-operation-log.test.ts` (запись отказа) | удалить (Б-9) |
| 438 «операции прогона успешны (кроме повтора регистрации)» | некролог сценария | — | удалить (Б-15): падение операции поймает соответствующий UC-тест |
| 445 `test.each` «в строках JSONL нет (кодовое слово)» (3 значения) | платформа (маска `F.sensitive`) | `node_modules/dmg-core/src/app/oplog/record-mask.test.ts`, `kernel/schema/sensitive-mask.test.ts` | удалить (Б-9); пометки `sensitive` в Def держит снимок (Б-7) |
| 453 «вход enrollStudent: enrollmentKey — '[redacted]'» | то же | то же, плюс 445 | удалить (Б-9) |
| 463 `test.each` «открытые данные остаются» | платформа («принцип открытых данных», D-124 пакета) | `record-mask.test.ts` | удалить (Б-9) |
| 497 «пять записей answer: q1 выбор и уточнение, q2, q3 выбор и уточнение» | UC одного модуля (questionnaire) | `backend/questionnaire/src/questionnaire.module.test.ts:48`, `.../uc/answer.uc.test.ts` | удалить (Б-4) |
| 501 `test.each` (записи answer) | то же | то же | удалить (Б-4) |
| 509 «помеченный ответ в changes: answerCode и answerText — '[redacted]', questionCode и sensitive открыты» | платформа (маска `changes`) | `record-mask.test.ts` | удалить (Б-9) |
| 524 «вход answer помеченного вопроса открыт (решение q_c8q6oo6gon, A)» | платформа | `record-mask.test.ts` | удалить (Б-9) |
| 531 «код ответа и текст уточнения непомеченного q1 открыты в changes своих записей» | платформа | `record-mask.test.ts` | удалить (Б-9) |
| 556 «retainDays: 90 — файл старше 90 дней удаляется, свежий остаётся» | порт сборки (настройка журнала) | — | оставить: единственное место, где `retainDays` сборки сверен с поведением |

## 5. Грубые дубли между файлами и сомнения

### Пары
| it A | it B | что общего |
|---|---|---|
| `runners/assembly/src/u7-caller-resolver.school.test.ts:53,60` | `runners/assembly/src/u7-caller-resolver.test.ts:154` | ветка «роли школы из переданного списка, оба входа»; различие — источник списка (реальное хранилище против литерала), код резолвера один |
| `runners/assembly/src/u7-caller-resolver.school.test.ts:53` | `runners/assembly/src/school/school-roster.test.ts:16,20,24` | «кто ментор/организатор» — `SchoolRoster.rolesOf` |
| `runners/assembly/tests/u7-app.student.test.ts:184` | `backend/peer-review/src/peer-review.module.test.ts:94` | ребро stream.student.completed → ER, одна и та же проводка на настоящей шине |
| `runners/assembly/tests/u7-app.student.test.ts:203` | `backend/stream/src/student/uc/complete-step.uc.test.ts:75` | «последний шаг → programFinished и sessionClosed по одному разу» |
| `runners/assembly/tests/u7-app.student.test.ts:165` | `runners/assembly/tests/u7-app.test.ts:510` | ребро enrollStudent → fulfillWish (в 510 в компании ещё трёх) |
| `runners/assembly/tests/u7-app.test.ts:632` | `backend/peer-review/src/peer-review.module.test.ts:94` | то же ребро, что 184 |
| `runners/assembly/tests/u7-app.school.test.ts:125` | `backend/stream/src/stream/uc/list-stream-group-recipients.uc.test.ts:39` | список получателей группового уведомления |
| `runners/assembly/src/data-dir-audit.test.ts:71` | `runners/assembly/src/infra/data-dir-audit.test.ts:47` | отказ записи `v.safeParse` (разные схемы) |
| `runners/assembly/src/infra/file-replay-store.test.ts:116` | `…:219` | рестарт хранилища |
| `runners/assembly/src/infra/file-replay-store.test.ts:175` | `…:165` | битый файл |
| `scripts/legacy-ui-import-scanner.test.ts:83` | `scripts/ui-code-scanner.test.ts:59` | многострочный импорт: номер строки у спецификатора |
| `scripts/legacy-ui-import-scanner.test.ts:28` | `scripts/ui-code-scanner.test.ts:59,41` | формы импорта (динамический, побочный, `export from`) — обе через `scripts/import-targets.ts` |
| `scripts/agents-sync.test.ts:46` | `node_modules/dmg-core/src/cli/role.test.ts:70` | `Role.render('claude')`: инструменты, модель, общий блок |
| `scripts/agents-sync.test.ts:66` | `node_modules/dmg-core/src/cli/role.test.ts:91` | `Role.render('pi')` |
| `scripts/agents-sync.test.ts:193` | `…:201` | `compareCopies`: пустой и непустой результат одной функции |
| `scripts/oplog.test.ts:67,86` | `node_modules/dmg-core/src/cli/main-oplog.test.ts` | CLI пакета: `--json`, «нет каталога» |
| `scripts/pm2-config.test.ts:29` | `…:25` | `NODE_ENV=production` (второй проходит за счёт `??`) |
| `scripts/subagent-gate.test.ts:54` | `…:42` | код 0 → не ошибка |
| `scripts/arch-check.test.ts:36` | шаг `arch:check` в `bun run check` | полный прогон проверки по настоящему дереву (≈1,4 с) |
| `scripts/open-school.graph.test.ts:47,76` | `docs/state/openSchoolUi/school/*.md` | узлы и `reads` UI-школы |
| `scripts/open-school.graph.test.ts:12` | `docs:gen --check` | вход `graph.app` и версия в `graph.json` |
| `scripts/domain-arch.test.ts:11,24` | `.dmg/config.json` | раскладка слоёв |
| `scripts/domain-arch.test.ts:63,157,163` | тесты `ArchChecker` в `dmg-core` | ARC-13/14/15 |
| `scripts/graph-id-set.test.ts:15` | `scripts/call-classifier.test.ts:72` | правило «полный id или уникальный хвост ≥ 8» (не дубль: класс против классификатора, но второй раз то же правило) — держатель при переносе `graph-id-set.test.ts:15` |
| `authoring/w3school/src/core/course-service.test.ts:57` | `…:35` | `parseCourse` и его результат на диске |

### Импорт и вызовы `scripts/graph-diff.ts`
- Импортирует и запускает **только** `scripts/graph-diff.test.ts` (`import { GraphDiff } from './graph-diff.ts'` и `Bun.spawn` по пути скрипта).
- В `package.json` скрипта нет (`grep graph-diff package.json` — пусто), в `check` не входит.
- В `.sh`/`.yml`/`.cjs` вхождений нет.
- В документации — только история: `docs/decisions.md:369` (`D-OS-17`: «Сравнение графов — `git diff docs/state` и `docs:gen --check`; инструмент `scripts/graph-diff.ts` снимается») и GR-02 (тот же файл, старый механизм UI), архив трека `u7-layout_20261125`.
- Вывод: удаление инструмента вместе с тестом ничего не ломает; `D-OS-17` уже принято.

### `*.e2e.ts` в `scripts/`
`scripts/gen-e2e.e2e.ts` — единственный, это сам приёмочный сценарий (`gen:e2e` в `check`, шаг 11,4 с по § 3.3, 5 `test`), не тест рядом с кодом: не размечается (по брифу) и в 49 файлов не входит. Отдельного «что делать с `*.e2e.ts`» решения не требуется — других нет.

### Что не решил и почему
1. `scripts/open-school.graph.test.ts` — файл по вердикту убирается целиком, но `summary.md:1549` (охват `school-community.scode.test.ts`) называет его держателем «чтений экрана». Ссылку надо перенести на снимок `docs/state/openSchoolUi/school/schoolCommunity.md` при удалении — иначе «где покрыто» повиснет. Решение за оркестратором: удалять файл вместе с правкой строки 1549 или оставить один тест `reads`.
2. § 2, `Б-12` в `agents-sync.test.ts:193` — спорен: тест держит отсутствие ложных срабатываний `compareCopies` (пустые `changed`/`missing`/`extra`), а соседний 201 таких утверждений не делает. Признак формально есть («пустой вход → пустой результат»), своей ветки нет — оставлен в § 2 как механический; при сомнении оркестратора это первый кандидат на возврат.
3. `scripts/doc-links.test.ts:193/215` — 193 оставлен «как есть» (по числу альтернатив `HISTORY`); 215 — не «как есть», а дыра охвата: исключения `node_modules/`, `data/`, `authoring/w3school/` не проверены ни одним параметром. Дописать три строки — правка теста, а не кандидат на удаление; делать автору Ф7-реализации.
4. `scripts/ui-code-scanner.test.ts:151` — три зоны в цикле: `tests-raw.txt` видит одно объявление, `bun test` — три теста. Если решите считать по исполненным, сводка по этой строке меняется на 11/9.
5. `tests/u7-app.oplog.test.ts` — 10 из 12 `it` убираю как поведение платформы (`record-mask.test.ts`, `sensitive-mask.test.ts`) и UC-сценарии. Но это единственное место сборки, где журнал действительно читается с диска: если решите, что «один прогон» — это ровно `410 + 556`, файл сокращается с 20 исполненных тестов до 2.
6. `authoring/w3school/src/core/course-service.test.ts` — оба теста (`35`, `57`) создают `test-w3s-data/` и `test-output/` **в каталоге пакета**, а не во временном. Убирают за собой в `afterAll`, но параллельный прогон двух файлов пакета делит `test-output/`. Это находка вне «пользы теста»: чинить (перевести на `TempDir`) — автору, не Ф7.
7. `runners/assembly/src/data-layout.test.ts:22,30,36` — «ровно N»-подобные: закрепляют три пути из ~15 агрегатов. Требование (файл в подкаталоге `streams/` → попадает в бэкап) своим не заменяется, поэтому не в § 2; правильнее один тест-инвариант «все пути `DATA_FILES` лежат в каталогах, которые берёт `scripts/backup.sh`».
