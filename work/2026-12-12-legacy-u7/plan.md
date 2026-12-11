# План: «Уборка старого процесса в u7» (трек У)

Spec — [spec.md](./spec.md); опись — [legacy-inventory.md](../maps/legacy-inventory.md) (номера § ниже — её); карта — [legacy-process.md](../maps/legacy-process.md).

## 0. Саммари

**Как делаем.** Пять фаз, после каждой гейт `check` зелёный и система рабочая: старое лежит, пока на него никто не ссылается, и удаляется одной фазой после расклада.

1. **Ф1 Справочное** — листы `process/` переезжают в `docs/` (таблица раскладки ниже), ссылки нового формата — на новые адреса; правки Т1 пп. 2–5, 12.
2. **Ф2 Знание старых ролей и conductor** — правила из ролей проекта, `common.md`, `process/agents.md`, `workflow.md`, `queue.md`, `tracks.md`, скилов `architecture`, `questions`, `conductor-docs` — в листы специалистов, процессы, `roadmap/`; маршрут без скилов и без привязки к среде — в `AGENTS.md` (Т1 п. 1).
3. **Ф3 Живые документы** — `README.md`, `llms.txt`, `docs/`, активные `roadmap/` без ссылок на старое; история не переписывается; запись «где переход» в `AGENTS.md` и `dev-system.md`.
4. **Ф4 Удаление, гейт и конфиги** — после «да» на расклад: архив в git, удаление, `package.json`, `doc-links.ts`, `agent-gate`, `.dmg/config.json`, `.claude/settings.json`.
5. **Ф5 Вне репо** — agora (ответ R-1, запрос о битых ссылках polis и обновлении привязки u7), память агента.

**Главные решения.** Новые листы — рядом с живыми того же рода (`docs/architecture/`, `docs/ops/`), новые разделы — по § 9 (`docs/guides/testing/`, `docs/guides/content/`): два каталога «архитектуры» — хуже, чем отложенный переезд. Документы правятся до удаления (порядок карты «гейт → удаление → документы» переставлен): иначе гейт ссылок красный между фазами. Удаление — одним коммитом на группу, без переноса истории.

**Что уже есть и берём.** `docs/ops/` (backup, data), `docs/guides/channels/` (образец навыка: `index.md` — маршрут), листы специалистов `docs/product/people/` (уже ссылаются на `node_modules/…/SKILL.md` по пути), `scripts/doc-links.ts` — ловит битые пути, `agent-gate.ts` — гейт фазы.

**Вопросы человеку** — один: расклад удаления (§ 6) — «да» до Ф4.

## 1. Расхождения

- **Spec п. 1 `tasks.md` «скилы пакетов через `dmg:sync`»** снят решением 5 (в spec, «Решено без человека»).
- **39 файлов архива вне git есть только в основной копии** (`~/dev/kalki/u7-school/conductor/archive/`, игнорируются): в этой копии их нет. Ф4 копирует их оттуда (только чтение основной копии) и коммитит `git add -f`.
- **`process/naming.md` спорит с кодом** (Т1 п. 5: префикс модуля в имени экрана против `groupRequest`, `studentCard`): лист правится под код (поведение сохраняется), расхождение — в журнал.
- **`process/test-worlds.md` § 5** называет закрытый раннеру вход `@u7-scl/be-stream` (Т1 п. 3) — правится при переносе.
- **К ещё на моделировании**: версии `dmg-core` без доставки к Ф4, скорее всего, не будет. Тогда u7 сама убирает из `.dmg/config.json` секции `roles` и `skills` (проверка, что `dmg-core sync --check` 0.19.1 их не требует, — в брифе Ф4); `instructions` (блок в `AGENTS.md`) остаётся до К.
- **П не заведён**: `.pi/extensions/` и `scripts/subagent-*` (+тесты) остаются до П; в итог — хвост с условием снятия.

## 2. Что уже есть

См. саммари. Не создаём: второго оглавления процесса (`process/index.md` уходит, вход — `AGENTS.md` и `docs/index.md`); второй таблицы серий ID (общая — `~/dev/agora/knowledge/numbering.md`); машинного знания (agora).

## 3. Устройство — раскладка

| Откуда | Куда | Что ещё |
|---|---|---|
| `process/numbering.md` | `docs/architecture/numbering.md` | только серии u7 и их реестры, «последний выданный ID»; общая таблица — ссылкой на agora; ссылка со скила product и менеджера (Т1 п. 2) |
| `process/naming.md` | `docs/architecture/naming.md` | правка под код (Т1 п. 5) |
| `process/rules.md` | `docs/architecture/rules.md` | роль `dmg-reviewer` → «ревью» |
| `process/platform-edit.md` | `docs/ops/commands.md`, «Подъём пакета платформы» | без `agents:sync`; `request.md` ссылается сюда |
| `process/workflow-commands.md` | `docs/ops/commands.md` | без `agents:*`, типов коммита `conductor(...)`; + подготовка свежей копии к гейту (Т1 п. 12), устройство гейта фазы (`agent-gate.ts`, `AGENT_GATE_JOBS`), «Тропинки» (`token-economy.md` § 4) |
| `process/workflow-release.md` | `docs/ops/release.md` | без записи в `plan.md` трека |
| `process/release-check.md` | `docs/guides/testing/release-check.md` | + подготовка живого прогона из свежей копии (`.env`, `SCHOOL_ORGANIZER_IDS`, Т1 п. 4) |
| `process/test-worlds.md` | `docs/guides/testing/test-worlds.md` | правка § 5 (Т1 п. 3); `docs/guides/testing/index.md` — навык |
| `process/content/**` | `docs/guides/content/**` | перенос без правки текста; `index.md` — навык |
| `process/questions.md` | `docs/product/people/index.md`, «Что идёт человеку» (дополнение) | дубль не переносится |
| `process/{token-economy,deepseek,environments}.md` | agora (уже там) | ссылки — на agora или убираются |
| `process/{agents,agent-roles,agent-modes,team-roles}.md`, `.agents-core/{common.md,roles/<проектные>,personas/}` | листы `docs/product/people/`, `docs/product/about/personas/` | только знание, которого там нет (Ф2) |
| `conductor/workflow.md` принципы 4–7, TST-08 | `docs/product/processes/shared/implementation.md` | — |
| `conductor/queue.md` пп. 22, 25, «На рассмотрение»; `conductor/tracks.md` кандидаты | `roadmap/index.md`, `roadmap/discussion.md` | `work/index.md` не правим (очередь координатора) |
| `conductor/index.md` «когда обновлять документацию» | `docs/product/people/documentalist.md` | — |
| скилы `architecture`, `questions`, `conductor-docs` | `AGENTS.md` «Где искать», «Код и платформа»; `documentalist.md` | маршрут по путям, без «загрузи скил» |

Владельцы новых листов: `docs/architecture/*` — tech-lead (поле `owns`), `docs/ops/*` — developer, `docs/guides/testing/*` — test-designer и tester, `docs/guides/content/*` — пока без специалиста (методиста нет) — запись documentalist'у.

## 4. Фазы

| Фаза | Цель | Режим, комната | Критерии | Зависит |
|---|---|---|---|---|
| Ф1 Справочное | каждый справочный лист `process/` доступен по новому адресу из нового формата | поведение сохраняется; задание Sonnet medium по брифу (механика), сверка — менеджер | spec кр. 1 (справочное); `docs:links` зелёный; старые листы ещё лежат | — |
| Ф2 Роли и conductor | знание старых ролей и conductor — у специалистов; `AGENTS.md` без скилов и среды | поведение сохраняется; Opus (суждение: что знание, что история) | spec кр. 1, 4 | Ф1 (адреса) |
| Ф3 Живые документы | ни один живой документ не ведёт в старое; запись «где переход» | Sonnet medium по списку описи § 7 | spec кр. 3 (кроме удаления), 5 (запись) | Ф1, Ф2 |
| Ф4 Удаление, гейт | старого нет; гейт без `agents:check` | после «да» на расклад; Sonnet low по готовому списку, гейт — менеджер | spec кр. 2, 3, 5 (архив в git) | Ф3; «да» Нурболата |
| Ф5 Вне репо | agora и память в согласии с репо | менеджер (agora — основная сессия проекта: через координатора) | spec кр. 7 | Ф4 |

Приёмка (после Ф5): `bun run check`; ревью Opus high — справочное не потеряно, ссылки живые; свежий читатель Fable high — контрольные вопросы «как сделать X» (spec кр. 6).

## 5. Данные, доступ

Триггеры data-keeper и security-auditor не сработали: `data/` и код продукта не трогаем. Чтение основной копии (`~/dev/kalki/u7-school`) — только для 39 файлов архива.

## 6. Расклад удаления — Нурболату до Ф4

| Что | Файлов (tracked) | Где останется ссылка |
|---|---|---|
| `conductor/` (архив 196 треков, workflow, очередь, реестр) | 337 + 39 вне git (сначала коммитом) | `AGENTS.md`, `roadmap/dev-system.md`: тег `v0.17.2`, слияние `6bb335f69`, коммит архива |
| `process/` | 24 | справочное — в `docs/` (§ 3), остальное — git |
| `.agents-core/` (роли, общий блок, персоны-гипотезы) | 18 | знание — в `docs/product/people/`, `about/personas/` |
| `.claude/agents/`, `.pi/agents/` (копии ролей) | 13 + 13 | — |
| `.pi/skills/` (+ симлинк `.claude/skills`) | 21 | маршрут — `AGENTS.md`; навыки пакетов — `node_modules/…` |
| `.pi/settings.json`, `subagent.json`, `task--*.md` | 3 | машинное — agora |
| `scripts/agents-sync.ts`, `pi-role.ts` (+тесты) | 4 | — |
| `package.json`: `agents:sync`, `agents:check` (и звено в `check`); `.dmg/config.json`: `roles`, `skills`, исключения `conductor/*` | правка | — |
| `.claude/settings.json`: хук `SubagentStop` | правка | `env` остаётся |
| **После трека П:** `.pi/extensions/`, `scripts/subagent-{config,gate}.ts` (+тесты) | 3 + 4 | — |

Итого ≈ 470 файлов в git, 39 — сначала в git. Не удаляем: `authoring/`, `lint-fixtures/`, `logs/`, `scripts/agent-gate.ts`, `trails`.

## 7. Вопросы человеку

- ~~Расклад § 6~~ — «да», 2026-12-12.

## 8. Решено без человека

- **Порядок фаз** — документы до удаления, а не после (карта: «гейт → удаление → документы»): каждая фаза оставляет гейт зелёным. Переиграть — нечего, порядок внутренний.
- **Новые листы рядом с живыми** (`docs/architecture/`, `docs/ops/`), разделы `guides/testing/`, `guides/content/` — по § 9. Переиграть — работа «раскладка § 9» из очереди.
- **Без версии К к Ф4** — u7 убирает `roles` и `skills` из своего конфига сама; `instructions` остаётся до К.
- **Ф5 agora** — запросы пишет основная сессия проекта: передаю тексты координатору.

## 9. Вердикты

**Утверждено** Нурболатом по саммари 2026-12-12; расклад § 6 — «да» в присланном виде (через координатора). 39 файлов архива коммитит координатор в `main`.


- **tech-lead:** согласен — раскладка по § 9 с оговоркой о живых каталогах; каждая фаза оставляет гейт зелёным; расхождения названы.
- **documentalist:** согласен — у каждого нового листа есть путь (`AGENTS.md`, лист специалиста, `docs/index.md`) и владелец, кроме `guides/content/` — записано; один факт — одно место (нумерация, машинное знание — agora).
- **architect:** не приглашён — триггеры (хранилище, транспорт, связи модулей, правка платформы) не сработали.
