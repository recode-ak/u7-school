# Итог трека: запросы к графу — `show`, `impact`, `who-calls`

**Трек:** `graph-queries_20261208` · [spec](./spec.md) · [план](./plan.md)

Итог заполняется по завершении трека; до того — базовая линия и пилот ролей.

## Базовая линия (2026-12-08)

| Репо | Точка | `bun run check` | `CI=true bun test` |
|---|---|---|---|
| u7-school | `a10aced1e` (ветка `graph-queries`) | зелёный | 6409 pass / 0 fail, 529 файлов, 333 снимка |
| `dmg-core` | `37b4565` (`v0.16.2`, ветка `graph-queries`) | зелёный | 3127 pass / 0 fail, 227 файлов |

Свежая рабочая копия u7-school: до `bun run seed:fixtures` 5 тестов `DataDirAudit` красные — `data/fixtures` не под git (ловушка chronicle `R-20261015-0911-18`), посев пишет только в `data/fixtures` копии.

## Удалённые тесты (TST-08)

| Тест | Что защищал | Где покрыто |
|---|---|---|
| `state-docs.code` «UC без файлов: строки «Код:» нет, узел в промахах с причинами по слотам» | полный промах и причины | `node-code-resolver.test.ts` «промах: частичный… полный»; отсутствие «Код:» — `state-docs.code` «`new StateDocs(app)` без индекса» |
| `state-docs.code` «UC только в domain: один путь, в промахах — причина слота backend» | частичный промах | `node-code-resolver.test.ts` «промах: частичный…»; «Код:» с одним путём — `state-docs.code` «два кандидата в слоте» |
| `state-docs.code` «промахи — по `id` в кодовых единицах…» | порядок промахов и причин | `node-code-resolver.test.ts` «`coverage`…» |
| `state-docs.code` ««всего» не зависит от найденных файлов…» | `total` без индекса | `node-code-resolver.test.ts` «`coverage`…», «`of` без индекса» |

Остальные удаления Ф1 — тесты самого среза до коммита (дубли по ревью), в историю не попали.

## Пилот ролей

| Фаза | Роль | Модель | Итог |
|---|---|---|---|
| Ф1 бриф | `dmg-tech-lead` | Sonnet, high | черновик брифа: 245k токенов, 63 вызова, 14 мин; 7 расхождений spec, вопросы S1/S3 → Нурболат (A/A) |
| Ф1 red | `dmg-test-designer` | Sonnet, high | 40 вызовов, ≈183k, 10 мин; 12 падений по делу, +2 охранных; 7 сомнений — разобраны оркестратором (T4) |
| Ф1 green | `general-purpose` | Opus | 41 вызов, ≈157k, 6,5 мин; гейт с первого круга, 3194 pass |
| Ф1 ревью | `dmg-reviewer` | Opus | 29 вызовов, ≈132k, 5 мин; 0 error, 5 major (1 поведение, 4 дубля), 10 minor, 1 question |
| Ф1 правки | `general-purpose` | Opus | 16 вызовов, ≈30k, 3 мин; 3185 pass; `dmg-core` `011e02a`, `77fb576` |
| Ф2 бриф | `dmg-tech-lead` | Sonnet, high | 53 вызова, ≈197k, 9,5 мин; замер на u7 ≈0,3 с на запрос — мера (кэш, индекс) не нужна; стратегических вопросов нет, 9 тактических — по рекомендациям |
| Ф2 red | `dmg-test-designer` | Sonnet | 23 вызова, ≈118k, 4,5 мин; 21 fail + 4 файла без модулей — по делу; 1 расхождение образца брифа (порядок `totals`) |
| Ф2 green | `general-purpose` | Opus | 30 вызовов, ≈137k, 10 мин; 3234 pass; 1 правка теста (порог Ф1), 1 круг по biome (`AppFile` — экземпляр) |
| Ф2 ревью | `dmg-reviewer` | Sonnet, high | 17 вызовов, ≈94k, 2 мин; 0 error, 1 major (порядок Р-5 без теста), 6 minor, 2 question |
| Ф2 правки | `general-purpose` | Opus | 4 вызова, ≈10k, 1 мин; 3232 pass; `dmg-core` `f8d4576` |
| Ф3 документы | `general-purpose` в роли `documentarian` | Sonnet | 40 вызовов, ≈136k, 4,5 мин; `docs:covers --strict` 11 warn → 0; D-123, лист `reference/graph-query.md` |
| Ф3 сверка | `documentarian` (вместо `dmg-reviewer`: diff — документы) | Sonnet | 19 вызовов, ≈81k, 1,5 мин; 0 error/major, 7 minor — 6 поправил оркестратор, 1 отклонён |
| Ф3 релиз | оркестратор | Opus | `dmg-core` `fe7b77e`, `3cad240`, тег `v0.17.0` локально; гейт релиза поймал `process.md` (`covers: agents/**`) |
| Ф4 red | `dmg-test-designer` | Sonnet | 20 вызовов, ≈67k, 2 мин; 22 fail по делу; у Telegram своих видов нет |
| Ф4 green | `general-purpose` | Sonnet | 8 вызовов, ≈53k, 2 мин; ожидания не правились, 2 переименования по NM-01; 7882 pass |
| Ф4 ревью | `dmg-reviewer` | Sonnet | 2 вызова, ≈35k, 0,5 мин; 0 error, 1 major (тест на вид → табличный), 2 minor, 2 question |
| Ф4 правки | `general-purpose` | Sonnet | 6 вызовов, ≈10k, 1,5 мин; 7849 pass; `dmg-ui` `083407b`, `e2d9bb7` (D-UI-157 и релиз — оркестратор) |
| Ф5 бриф | `dmg-tech-lead` | Sonnet | 35 вызовов, ≈160k, 11 мин; формат транскриптов — по реальным файлам, прототип классификатора (обход ≈118 из 187 вызовов, ≈426k по Р-2); стратегических вопросов нет, 6 тактических — по рекомендациям |
| Ф5 red | `dmg-test-designer` | Sonnet | 7 + 2 вызова, ≈70k, 3 мин; 32 теста, все падают по отсутствию модулей; круг правки типов теста по эскалации автора |
| Ф5 green | `general-purpose` | Sonnet | 13 + 2 вызова, ≈97k, 4,5 мин; 37 pass, `check` 6446 pass; прогон на `state-for-agents` в пределах 5 % от ориентира брифа |
| Ф5 ревью | `dmg-reviewer` | Sonnet | 11 вызовов, ≈64k, 1 мин; 0 error, 1 major (сегменты `grep` в кавычках), 4 minor, 1 question |
| Ф5 правки | `dmg-test-designer` + `general-purpose` | Sonnet | 2 круга, ≈6 вызовов, ≈20k, 6 мин; первый учёл только `\|` — разбор оркестратора по транскриптам; `id` 7 → 13, ориентир брифа совпал |

## Родственный проект

- Шаг «Тропинки» (`workflow.md`) и § 4 `token-economy.md` — в polis не нужно сейчас: polis на `dmg-core` 0.14.0, без `docs/state/` и запросов к графу; переносить шаг и скрипт `agent-trails` — при подъёме polis на 0.17.0+.

## Приложение: `impact` на T2 (Ф5, после подъёма)

`bunx dmg-core impact createReview` и `show createReview` без пути (файл — `graph.app`), u7-school на `dmg-core` 0.17.0 и `dmg-ui` 0.24.0; 0,24 с на запрос.

- **`impact`, зависят (5):** действие `reviewInput/write` (invokes) → экран `reviewInput` (хозяин) → UI-модуль `peer-review` и сторис `writeReviews` (includes) → приложение UI `openSchoolBot`; у экрана и сторис — пути к коду.
- **`impact`, запускает (2):** событие `review/created` → уведомление `reviewReceived`.
- **`show`, исходящие:** правила `recipientAllowed`, `windowOpen` (checks); ошибки `REVIEW_RECIPIENT_NOT_ALLOWED`, `REVIEW_WINDOW_CLOSED`, `REVIEW_CAMPAIGN_NOT_FOUND` (failsWith); агрегат `review` с путём (touches).

| Затронутое из ответов замера 2026-12-08 | Есть в графе | Чем найдено |
|---|---|---|
| UC `createReview` | да | цель запроса, пути домена и backend |
| правила окна и адресата | да | `show` (checks) |
| новая ошибка запрета перезаписи | нет | узла ещё нет — её создаёт сама задача |
| агрегат `review` (`overwrite`) | да | `show` (touches), путь `review.ar.ts`; метод `overwrite` — код |
| экран `reviewInput`, его код | да | `impact`, глубина 2 |
| сторис `writeReviews` (`updated`, примеры `rewrite*`) | сторис — да; варианты и примеры — нет | `impact`, глубина 3; примеры экрана — код |
| хаб, ведущий на ввод при одном адресате | нет в `impact` | навигация (`leadsTo`) не обходится по В-7; виден из `show reviewInput` (входящие) |
| тексты, тесты, гонка двух отправок, данные без миграции | нет | вне графа по замыслу (строка «карта, а не код») |
