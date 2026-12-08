# Бриф Ф4: `dmg-ui` — разметка связей для запросов, релиз 0.24.0

Трек `graph-queries_20261208` · [spec](../spec.md) · [план](../plan.md) · режим «По образцу», бриф — оркестратор.

Рабочая копия: `~/dev/tools/dmg/graph-queries/dmg-ui`, ветка `graph-queries` от `v0.23.0`; `dmg-core` поднят до `v0.17.0` в `package.json` (peer `^0.17.0`, dev `#v0.17.0`), `bun install` выполнен.

## Что дал `dmg-core` 0.17.0 (D-123)

Порт видов графа: у вида связи необязательное `impact?: GraphEdgeImpact` (`calls` — обращается, входит в `who-calls`; `depends`; `launches`; `launchedBy`; нет поля — связь не обходится), у вида узла — `partOfParent?: boolean` («изменение узла затрагивает хозяина `parent`»). Норма — `node_modules/dmg-core/docs/reference/graph-query.md` § 4; образец разметки — `node_modules/dmg-core/src/testing/example/screen/screen-kinds.ts`, ядра — `src/graph/domain/domain-kinds.ts`; гайд — `docs/guides/graph-extension.md` шаг 2.

## Разметка (решена в Ф1 сверкой на T2 — [f1-query-core.md](./f1-query-core.md) «Сверка набора связей на T2»)

Связи `dmg-ui` (`packages/core/src/graph/ui-kinds.ts`, `UI_EDGE_KINDS`):

| Вид | `impact` |
|---|---|
| `invokes`, `reads`, `recipients` | `calls` |
| `catches`, `includes`, `requires` | `depends` |
| `notifiedBy`, `refreshedBy` | `launchedBy` |
| `leadsTo`, `leads`, `links`, `redirects`, `entry`, `omits` | без поля (навигация, вход, отрицание) |

Chat (`packages/chat-ui/src/graph/chat-kinds.ts`): `chatEnters`, `chatOpens` — без поля. Web (`packages/web-ui/src/graph/page-kinds.ts`): `opens` — без поля. Telegram (`packages/tg-bot/src/graph/`) — проверить, есть ли свои виды; есть — навигация без поля, иное — вопрос оркестратору.

Виды узлов `partOfParent: true`: `action`, `notificationAction`, `screen`, `story`, `notification` (`UI_NODE_KINDS`), `chatSignal`, `chatReaction` (`CHAT_NODE_KINDS`). Без подъёма: `uiModule`, `uiApp`, `uiSet`, `chatMessenger`, `chatEntry`, `chatEntryPoint`, `pageRoute`.

Ожидаемо на u7 (`impact createReview`, Ф5): действие `reviewInput/write` → экран (подъём) → сторис (`includes`) и UI-модуль (подъём) → приложение UI; «запускает»: событие `review/created` → уведомление `reviewReceived`.

## Границы

- Менять: описания видов в `packages/{core,chat-ui,web-ui,tg-bot}/src/graph/*kinds*.ts` (или где задан вид), их тесты; новый тест запросов на учебном UI-приложении пакета.
- Не трогать: формат `graph.json`, состав учебного приложения (узлы и рёбра), `dmg-core`, u7-school. Версии поставщиков (`CHAT_VERSION` и т. п.) и `package.json` `version` — шаг релиза (оркестратор).
- Не коммитить.

## Шаги

1. **Red** (`dmg-test-designer`): тест-перечень — каждый вид связи и узла `dmg-ui` (ядро, chat, web, telegram) размечен по таблице или явно без пометки (полный перечень, новый вид без решения — падение); тест `impact` и `who-calls` через `GraphQuery` (`dmg-core/graph`) на учебном UI-приложении пакета (найти фикстуру графа UI с доменом, напр. `packages/core/testing/ui-graph.fixture.ts` или учебное приложение пакета): действие → экран → сторис / UI-модуль → приложение UI; `reads` и `catches` обходятся; навигация (`leadsTo`) не обходится; «запускает» — событие → уведомление (`notifiedBy`). Запуск — падают.
2. **Green** (автор): разметка по таблице; гейт `bun run check`.
3. **Ревью** (`dmg-reviewer`).

## Правила

CODE-01…04 `dmg-core` (`node_modules/dmg-core/docs/reference/rules.md`) и правила `dmg-ui` (`docs/reference/rules.md` репо, если есть); TST-05…09. Ядро нейтрально к каналу (D-100): пометки — только в описаниях видов, без кода обхода в `dmg-ui`.

## Критерии приёмки

- `bun run check` `dmg-ui` зелёный; новые тесты были красными.
- Перечень видов — тестом; `impact` на учебном UI-приложении — путь действие → экран → сторис.

---
