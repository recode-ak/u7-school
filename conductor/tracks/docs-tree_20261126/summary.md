# Итог трека `docs-tree`

Spec — [spec.md](./spec.md), план — [plan.md](./plan.md).

## Базовая линия (2026-11-26)

| Репо | База | `check` | Тесты |
|---|---|---|---|
| `dmg-core` | `v0.9.1` (`ca39696`) | зелёный (lint 503 файла, типы, тесты, `docs:covers`, `docs:jsdoc`) | 2359 pass / 0 fail, 187 файлов |
| `dmg-ui` | `v0.7.1` (`f2bb66c`) | зелёный (lint 943 файла, типы, тесты) | 5567 pass / 0 fail, 284 файла |
| u7-school | `d70e209` | зелёный (`dmg:check`, `agents:check`, lint, типы, `arch:check`, `gen:e2e`, тесты) | `CI=true bun test` — 3683 pass / 0 fail, 361 файл |

u7-school: `arch:check` — нарушений 0; `dmg:check` — чисто; `graph` — узлов 195, рёбер 252, внешних ссылок 0.

## Финальный гейт (Ф11, 2026-11-26)

| Репо | Голова | `check` | Тесты: база → финал | `docs --check` |
|---|---|---|---|---|
| `dmg-core` | `57b8ef9` (`v0.10.0` + `discussion.md`) | зелёный | 2359 → 2753 pass / 0 fail, 187 → 204 файла | 0 нарушений, 64 документа |
| `dmg-ui` | `13f2820` (`v0.8.0` + `discussion.md`) | зелёный | 5567 → 5526 pass / 0 fail, 284 файла | 0 нарушений, 45 документов |
| u7-school | `9c45beec3` | зелёный | `CI=true bun test` — 3683 → 3682 pass / 0 fail, 361 → 360 файлов | 0 нарушений, 97 документов |

u7-school: `arch:check` — нарушений 0; `dmg:check` — чисто; `graph` — узлов 195, рёбер 252, внешних ссылок 0 (как в базе). Красного нет. Падение числа тестов `dmg-ui` (−41) и u7-school (−1) — снятые дубли `docs --check`, каждый — строкой в «Удалённые тесты»; рост `dmg-core` — новые проверки дерева, реестров и `roles.refs`.

## Замер до (ФР-8)

**Метод** (один на трек): скрипт [measure.ts](./measure.ts) — без зависимостей, в папке трека, а не в scratchpad (замер «после» — в другой сессии). Токены ≈ символы / 3,5 (символы, не байты). Файл пути считается целиком — агент читает файл, а не раздел; запись реестра (`путь@ID`) — только сама запись (как её даст `docs show`). Путь — файлы, которые агент обязан прочесть до нужного листа: `AGENTS.md` (грузится и субагенту), роль (несёт общий блок и блок проекта — отдельно не считаются), скилы, вход пакета, оглавления; лист — отдельной колонкой. Глобальные инструкции (`~/.claude`) не считаются — трек их не меняет. Запуск: `bun conductor/tracks/docs-tree_20261126/measure.ts [tasks.json]`; для «после» — JSON той же формы с новыми путями.

| Задача | Путь входа | Файлов | Путь, ток. | Лист | Лист, ток. |
|---|---|---|---|---|---|
| Добавить UC | `AGENTS.md` (2625), роль `dmg-api-author` (4145), скил `architecture` (926), скил `dmg-architecture` (1052), `guides/index.md` (969) | 5 | ≈ 9 717 | `guides/use-case.md` (129 строк) | 4 178 |
| Экран сторис | `AGENTS.md`, роль `dmg-ui-author` (6404), скил `architecture`, `dmg-ui/llms.txt` (2401) | 4 | ≈ 12 356 | `story-screen-notification.md` (218 строк) | 6 716 |
| UX-сценарий постановки | `AGENTS.md`, скил `conductor-newtrack` (3443), `product-guidelines.md` (1097), `agents.md` (6588, ради §9.1), запись D-OS-8 (818), `dmg-ui/llms.txt` | 6 | ≈ 16 972 | `story-screen-notification.md` | 6 716 |
| Ревью среза UI | `AGENTS.md`, роль `dmg-reviewer` (4468), скил `architecture`, `dmg-ui/llms.txt`, запись D-OS-7 (871) | 5 | ≈ 11 291 | `story-screen-notification.md` | 6 716 |
| Новый канал | `AGENTS.md`, роль `dmg-ui-author`, скил `architecture`, `dmg-ui/llms.txt` | 4 | ≈ 12 356 | `channel-package.md` (252 строки) | 11 982 |
| **Итого** | | 24 | **≈ 62 693** | | 36 308 |

Наблюдения «до»: у UX-сценария нет листа — знание разбросано по `product-guidelines.md`, `agents.md` §9.1 и D-OS-8; роль `dmg-ui-author` — самая тяжёлая (≈ 6,4 тыс.), в ней знание предмета; листы `dmg-ui` — 218–252 строки (бюджет Р-8 — 150).

## Замер после (ФР-8, Ф11)

Тот же скрипт и метод; пути — [measure-after.json](./measure-after.json): `bun conductor/tracks/docs-tree_20261126/measure.ts conductor/tracks/docs-tree_20261126/measure-after.json`. В путь вошли листы «Знаний проекта» роли (роль велит прочесть их до начала работы) — раньше это знание сидело в теле роли.

| Задача | Путь входа | Файлов до → после | Путь, ток. до → после | Лист, ток. до → после |
|---|---|---|---|---|
| Добавить UC | `AGENTS.md` (2376), роль `dmg-api-author` (3273), скил `architecture` (475), скил `dmg-architecture` (723), `guides/index.md` (539) | 5 → 5 | 9 717 → **7 385** (−24 %) | 4 178 → 4 178 (`use-case.md`) |
| Экран сторис | `AGENTS.md`, роль `dmg-ui-author` (3834), скил `architecture`, скил `dmg-ui` (550), `frontend.md` (1005), `naming.md` (2231) | 4 → 6 | 12 356 → **10 470** (−15 %) | 6 716 → 3 912 (`story-screen-notification.md`, 114 строк) |
| UX-сценарий постановки | `AGENTS.md`, скил `conductor-newtrack` (3462), роль `dmg-ux` (3645), `docs/ux.md` (887), `platform/ui/docs/index.md` (89) | 6 → 5 | 16 972 → **10 458** (−38 %) | 6 716 → 3 912 |
| Ревью среза UI | `AGENTS.md`, роль `dmg-reviewer` (3596), скил `architecture`, скил `dmg-ui`, `frontend.md` | 5 → 5 | 11 291 → **8 001** (−29 %) | 6 716 → 3 912 |
| Новый канал | `AGENTS.md`, роль `dmg-ui-author`, скил `architecture`, скил `dmg-ui`, `frontend.md`, `naming.md`, `dmg-ui` `guides/index.md` (963) | 4 → 7 | 12 356 → **11 433** (−7 %) | 11 982 → 5 751 (`channel-package.md`, 111 строк) |
| **Итого** | | 24 → 28 | **62 693 → 47 748** (−24 %) | 36 308 → 21 665 (−40 %) |

Критерий 5 spec закрыт по объёму: каждый путь короче, сумма −24 %. По числу файлов у «Экрана сторис» и «Нового канала» путь длиннее (+2 и +3): знание проекта вынесено из роли в листы `frontend.md`, `naming.md`, а `llms.txt` заменён скилом `dmg-ui` и оглавлением. Наблюдения: UX-сценарий получил вход (роль `dmg-ux` + `docs/ux.md` вместо `product-guidelines.md`, `agents.md` § 9.1 и D-OS-8); листы `dmg-ui` уложились в бюджет Р-8 (114 и 111 строк); самый тяжёлый файл пути теперь `dmg-ui-author` (≈ 3,8 тыс.) — общий блок `dmg-core` и блок проекта, одинаковые у всех ролей.

## Закрепляющие тесты

Что изменится по ходу трека (число `it`/`test` на базе); каждое удаление — строкой в «Удалённые тесты».

| Тест | Репо | `it` | Фаза | Что будет |
|---|---|---|---|---|
| `scripts/docs-check.test.ts` | `dmg-core` | 23 | Ф3 | ссылки и якоря — в `docs --check`; остаются направления D-59, `GR-NN`, `@see`; дубли — удалить |
| `src/gen/project-config.test.ts` | `dmg-core` | — | Ф3, Ф5 | секции `docs`, `roles.refs` |
| `src/arch/debt-checker.test.ts`, `deviation-registry.test.ts`, `arch-checker.test.ts` | `dmg-core` | — | Ф4 | формат записи `debt.md` не меняется (Р-14) — должны остаться зелёными без правки |
| `src/cli/role.test.ts`, `instructions-block.test.ts`, `dmg-core-cli.test.ts`, `dmg-core-cli.providers.test.ts` | `dmg-core` | — | Ф5, Ф6 | блок «Знания проекта», общий блок с «где искать», «Сомнение», «Навигация» |
| `src/cli/package-set.test.ts` | `dmg-core` | 7 | Ф8 | состав ролей поставщика (`dmg-ux`), скил `dmg-ui` |
| `src/cli/package-source.test.ts` | `dmg-core` | 12 | Ф8 | то же |
| `scripts/covers-check.test.ts`, `consumer-check.test.ts` | `dmg-core` | — | Ф6 | пути гайдов и `llms.txt` после разреза дерева |
| `checks/docs-links.test.ts` | `dmg-ui` | 14 | Ф7 | удалить как дубль `docs --check` (TST-08) |
| `checks/guide-tasks.test.ts` | `dmg-ui` | 31 | Ф7 | под новые листы гайда задач |
| `checks/rule-catalog.test.ts` | `dmg-ui` | 29 | Ф7 | сверить после разреза |
| `checks/track-references.test.ts` | `dmg-ui` | — | Ф7 | читает `debt.md`, `llms.txt` — сверить |
| `scripts/decisions-numbers.test.ts` | u7-school | 1 | Ф9 | удалить в коммите конвертации (иначе пустышка) |
| `scripts/subagent-gate.test.ts` | u7-school | 8 | Ф9 | `dmg-ux`, если пишущая роль |
| `scripts/agent-gate.test.ts`, `lint-rules.test.ts` | u7-school | — | Ф9, Ф10 | читают `common.md`, `decisions.md` — сверить |

## Удалённые тесты

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| Ф3 `dmg-core` `scripts/docs-check.test.ts` «живые ссылки и ID — чисто» | позитив ссылок и ID | `src/cli/docs/doc-links.test.ts` «все ссылки живые — чисто»; ID — тест «неизвестный ID» скрипта |
| Ф3 то же «битая ссылка» | нет файла | `doc-links.test.ts` «нет файла — DOC-04» |
| Ф3 то же «за пределы пакета» | выход за корень | `doc-links.test.ts` «за корень — DOC-04» |
| Ф3 то же: якорь свой и чужой; якорь без заголовка; заголовок в блоке кода (3) | якоря | `markdown-doc.test.ts` (якоря, заголовок в коде), `doc-links.test.ts` (якорь своего/чужого файла) |
| Ф3 то же «пустой якорь и `%` в `@see`» | декодирование якоря | `MarkdownDoc.hasAnchor` через `doc-links.test.ts` («#», «#100%») |
| Ф3 новые red-тесты до коммита (17): `doc-links` (4), `docs-checker` (4), `doc-kinds` «генерируемое» (3), `docs-tree` (2), `main-docs` (4) | правила `MarkdownDoc`, `DocsSettings`, чекера на уровне вызывающего | у владельца правила — `markdown-doc.test.ts`, `docs-settings.test.ts`, `docs-checker.test.ts`, `docs-tree.test.ts:44`; разбор — бриф Ф3, «Отчёт ревьюера» |
| Ф4 `dmg-core` `scripts/docs-check.test.ts` «неизвестный ID правила» | ID правил объявлены | `doc-ids.test.ts` «ID объявленной серии без записи — DOC-07» |
| Ф4 то же: «объявленные GR, суффикс поставщика»; «GR-99 не объявлен»; «реестр — строки таблицы раздела» | `GR-NN` | `id-grammar.test.ts` (длиннейший префикс), `doc-ids.test.ts` (нарушение на вхождение), `doc-registry.test.ts` (раздел-реестр) |
| Ф4 `src/arch/debt-checker.test.ts` «dist на любой глубине» | пропуск `dist` | переехал в `source-walk.test.ts`; у `DebtChecker` — связка |
| Ф4 `src/cli/docs-command.test.ts` «путь источника вне проекта — абсолютный» | правило пути | у владельца — `doc-registries.test.ts` (`pathOf`, 4 теста) |
| Ф6 `dmg-core` `scripts/docs-check.test.ts` контракт: `checkLinks` по всем документам | живость ссылок и якорей пакета | `docs:check` в `check` (DOC-04 по дереву) + новый тест «каждый документ пакета — в дереве `docs --check`» (сироты) |
| Ф6 то же: тест «ID документов и исходников пакета ведут на записи (DOC-07)» | ссылки на ID; объявление серий | ссылки — `docs:check`; объявление серий — новый контракт «реестры пакета объявляют серии пакета» (blocker ревью) |
| Ф6 `scripts/consumer-check.ts` `checkLinks` по поставке | файл не попал в `files` | `checkPackageDocs` — `docs --check` установленного CLI (+ тесты отказа без строк и сигнала) |
| Ф7 `dmg-ui` `checks/rule-catalog.test.ts`: `checkDecisions` (4 + контракт) | `D-UI-<n>` из кода и документов определён | DOC-07 `docs:check` (серия `D-UI`); ссылки из тестового кода — не покрыто по замыслу (D-70 `dmg-core`: тестовый код вне DOC-07), бриф Ф7 П-3 |
| Ф7 то же: `checkScenarios` (5 + контракт) | `GR-UI-NN` объявлен в реестре сценариев | DOC-07 (серия `GR-UI` — раздел-реестр `frontend-layers.md`) |
| Ф7 то же: `checkDebt` (5 + контракт) | «Последний выданный ID» `debt.md` равен максимуму | DOC-06 «не меньше максимума» (§ 6: закрытая запись удаляется — «равен» не переносится) |
| Ф7 `dmg-ui` `checks/docs-links.{ts,test.ts}` (26) | живость ссылок и якорей README, `docs/`, `llms.txt`, `debt.md`; существование 13 документов | DOC-04 `docs:check` по дереву от `llms.txt`; документ вне дерева — `checks/docs-tree.test.ts` (сироты); объявление серий — тот же файл (урок blocker Ф6) |
| Ф9 u7-school `scripts/decisions-numbers.test.ts` (1) | номер `D-NN` занят только в одном реестре — проекта или пакета | DOC-06 `docs --check`: номер у владельца и в архиве одновременно — ошибка (§ 6), реестр проекта объявляет архив серии `D` |

## Пилот ролей

- Ф2, бриф — `dmg-tech-lead` Opus `high` (≈ 193 тыс. токенов, 60 вызовов, 13 мин): черновик принят с правками по таблице «Решения приёмки» [брифа](./slices/f2-docs-format.md); ключевые утверждения сверены с кодом. Свежий читатель Ф2 — Sonnet вместо Opus (П-4).
- Ф2, лист и D-114 — `general-purpose` Opus, два захода (≈ 130 тыс.): первый — по брифу, второй — 9 правок ревью и читателя одним сообщением; ревью `dmg-reviewer` Opus (≈ 77 тыс., 0 error, 6 warn — все сняты); свежий читатель Sonnet (≈ 52 тыс.) — 5 из 5 по одному листу.
- Ф3, бриф — `dmg-tech-lead` Opus `high` (≈ 176 тыс. токенов, 51 вызов, 9 мин): черновик принят с 4 правками приёмки ([бриф](./slices/f3-docs-check.md)); утверждения о коде сверены.
- Ф3, red-тесты — `dmg-test-designer` Sonnet `high` (≈ 129 тыс., 7 мин): 178 тестов, проверены throwaway-прототипом; 17 из них ревью сняло как дубли уровня вызывающего — в брифе red-тестов просить «правило — у владельца, вызывающий — только связку».
- Ф3, реализация — `general-purpose` Opus (≈ 218 тыс. за два захода, 13 мин): первый — по брифу, второй — правки ревью (CODE-04, TST-08, нормализация путей); ревью `dmg-reviewer` Opus `high` (≈ 149 тыс., 4 error-группы) и повторное Opus (≈ 108 тыс., 0 error).
- Ф4, бриф — `dmg-tech-lead` Opus `high` (≈ 256 тыс. токенов, 76 вызовов, 19 мин): черновик с замером ложных DOC-07 принят с 9 решениями приёмки ([бриф](./slices/f4-docs-registry.md)); утверждения о коде сверены.
- Ф4, конвертер — pi `migrator` flash (60 ходов, 4 мин, $0.09): скрипт и коммит A без правок, сверка числа и ID — 85/124/37.
- Ф4, red-тесты — `dmg-test-designer` Sonnet `high` (≈ 202 тыс., 13 мин): 161 тест, прототип 952 pass; с указанием «правило — у владельца» ревью нашло лишь одну связку `pathOf` у вызывающего (против 17 дублей Ф3) — указание работает.
- Ф4, реализация — `general-purpose` Opus (≈ 225 тыс. за два захода, 15 мин); ревью `dmg-reviewer` Opus (≈ 159 тыс., 0 error, 3 warn — сняты). Конвертер и red-тесты шли параллельно: коммит A проверен `check` в отдельном worktree.
- Ф5, бриф — `dmg-tech-lead` Opus `high` (≈ 199 тыс. токенов, 43 вызова, 11 мин): черновик принят с 7 решениями приёмки ([бриф](./slices/f5-roles-refs.md)); файл-дополнение — случай найден, но кода в пакете нет (`sync` текст проекта не доставляет); утверждения о коде сверены.
- Ф5, red-тесты — `dmg-test-designer` Sonnet `high` (≈ 89 тыс., 3 мин): 51 тест, 49 red; ревью нашло один литерал текста владельца у вызывающего (TST-08). Реализация — `general-purpose` Opus (≈ 127 тыс. за два захода, 6 мин); ревью `dmg-reviewer` Opus `high` (≈ 85 тыс., 0 error, 3 warn) и `dmg-security-auditor` Sonnet (≈ 52 тыс., принимаемо, 1 warn — невидимые знаки в пути) — правки одним заходом.
- Ф6, бриф — оркестратор Opus без `dmg-tech-lead` (дерево задано D-114; [бриф](./slices/f6-tree.md)); общий блок — оркестратор. Документы — `general-purpose` Sonnet (≈ 123 тыс. + ≈ 142 тыс. на правки приёмки, 4 мин): 16 нарушений `docs --check` → 0, `llms.txt` 50 → 16 строк. Код — `general-purpose` Opus (≈ 102 тыс. + ≈ 115 тыс. на правки). Приёмка параллельно: `dmg-reviewer` Opus (≈ 149 тыс., 1 blocker — снятый контракт объявления серий), `documentarian` Opus (≈ 151 тыс., `covers:` и неточности `writing-docs.md`), свежий читатель Sonnet (≈ 112 тыс., 6 из 6, путь 2–5 файлов). Ссылки — без flash: внутри пакета их шесть, правил автор документов.
- Ф7, бриф — оркестратор Opus по образцу Ф6, без `dmg-tech-lead`; реестры и конвертер — оркестратор (запуск скрипта Ф4 — одна команда, flash не нужен). Документы и проверки — `general-purpose` Sonnet одним исполнителем по очереди (≈ 194 тыс., 8 мин): 30 нарушений → 0, `llms.txt` 46 → 15, тесты 5567 → 5526. Приёмка параллельно: `dmg-reviewer` Opus `high` (≈ 158 тыс., 2 error — ссылки «раздел N» механически в чужой гайд, лист в двух списках), свежий читатель Sonnet (≈ 104 тыс., 7 из 7, путь 2–6 файлов).

- Ф8, бриф — оркестратор Opus (`high`) без `dmg-tech-lead` ([бриф](./slices/f8-roles.md)); `D-UI-125`, `D-UI-126`, записи `DISC` и выпуск — оркестратор. Роль, листы, `dmg-ux`, процесс — `general-purpose` Opus (≈ 223 тыс., 10 мин); скил и smoke — Sonnet (≈ 71 тыс., 1 мин); правки приёмки — Sonnet (≈ 75 тыс., 1 мин). Приёмка параллельно: `dmg-reviewer` Opus `high` (≈ 189 тыс., 8 мин; 2 major — относительные ссылки скила ломаются в доставленной копии, неверные факты UI-06/CH-01 в процессе), свежий читатель Sonnet (≈ 79 тыс., 8 из 8). Тесты 5526 → 5526. Режим «Стандарт» оправдан: знание роли легло в листы по месту темы, а не по карте брифа (4 отклонения — все верные).
## Принятые без ответа решения

## Правки в `courses` (Р-1)

- `courses-dmg-ui_20261126/plan.md:68` — документы пакета разрезаны (Ф7): вместо `channel-package.md`, `story-screen-notification.md` — лист по теме правки из [оглавления гайдов](../../../node_modules/dmg-ui/docs/guides/index.md) (`channel-package-view.md`, `-boundary.md`; `story-screen-notification-run.md`, `-project.md`).
- Бриф и вызовы `dmg-ui-author` в `courses`: привязка к проекту — лист [frontend.md](../../architecture/frontend.md) (Ф9, `roles.refs`), а не раздел `.agents-core/common.md`.
