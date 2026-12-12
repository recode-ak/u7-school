# Журнал: «Подъём u7 на `dmg-ui` `v0.30.0` — ux, ui, tester дополнениями к основе `dmg-ui`»

| Дата | Шаг | Формат | Участники | Итог | Модель, время |
|---|---|---|---|---|---|
| 2026-12-12 | Свежая копия (координатор), вход | менеджер | — | `docs:check` в `main` красный: DOC-04 `work/2026-12-12-u7-base/plan.md:21` (пример `…#якорь` вне кода) — починен; DOC-07 D-UI-163 в `work/index.md` — снимается подъёмом | — |
| 2026-12-12 | Моделирование, рамка | штурм (одна шляпа) | product | `spec.md`; вопросов человеку нет | Opus, — |
| 2026-12-12 | Проектирование | штурм | tech-lead, architect | `plan.md`: 2 фазы + приёмка | Opus, — |
| 2026-12-12 | Ф1 подъём и пути | менеджер (шляпа developer) | — | 25 `package.json` → `#v0.30.0` (`bun.lock` → `d50c68f`); `AGENTS.md` «Где искать» → `docs/guides/index.md` пакета; `frontend.md` § 6 → `layer-review.md` § 5–6 (машина, читаемость, «глазами» — там; в u7 — `docs/ux.md`, вход графа); `ui-module.md:9` → `layer-code.md`; D-30 — пометка D-UI-163; `debt.md`, `discussion.md` пакета → `docs/roadmap/` (`roadmap/debt/product.md`, `ui-manifests.md`) | полный `check` ~35 с, зелёный, 5553 теста |
| 2026-12-12 | Ф2 основа слоя UI | менеджер (шляпы documentalist, tech-lead) | — | ux, ui, tester → дополнения к `node_modules/dmg-ui/docs/product/people/`; знание «до навыка» снято (tech-lead, developer, reviewer, test-designer, security-auditor, `common.md`, `acceptance.md`); оглавления `index.md`, `people/index.md`, `common.md` — «Основа» на `dmg-ui`; `docs/guides/channels/index.md` удалён; `AGENTS.md` «Вход», `llms.txt`, `dev-system.md:7` — цепочка u7 → `dmg-ui` → ядро; сверка — ниже. Процесс u7 `docs/product/`: 504 → 379 строк | `agent-gate` → полный check, зелёный (`docs:links` поймал пути пакета без `node_modules/` в `tech-stack.md`, DOC-02 — подпись `llms.txt`) |

## Сверка Ф2: что снято и где теперь

Основа — `node_modules/dmg-ui/docs/product/people/<лист>.md`, навык — `node_modules/dmg-ui/docs/guides/<лист>.md`.

| Было в u7 | Где теперь |
|---|---|
| ux: «На что смотришь», «Свой путь среди существующих» (где живёт путь, как похожее сделано), «Лишнее», «Режимы», «Выход», «Когда проверяешь готовое» | основа ux — те же пункты (+ «Кнопки — по нужности» вместо «Лишнее») |
| ux: навык «Что умеют каналы» по ситуации | основа ux, «Что читаешь» — та же таблица гайдов |
| ux: `docs/ux.md`, `platform/ui/docs/`, `docs/state/` (читаешь, правишь) | дополнение ux «Знания проекта», «Что правишь сам»; `docs/state/` — общий блок u7 |
| ui: все пункты «На что смотришь», «Выход», «Режимы», заключительный круг | основа ui — те же; примеры «человек, отзыв, поток» у «Повторяющегося блока» сняты (иллюстрация) |
| ui: «продукт показывает человека как есть»; `product-guidelines.md`; `chat.md` (сверка образца и альбома) | дополнение ui |
| tester: альбом, прогон, «Чего не решаешь», «Выход» | основа tester — те же (+ «первым — то, чего альбом не показал») |
| tester: «человек рядом и на расстоянии»; `release-check.md`, `test-worlds.md`, `test-modes.md` | дополнение tester |
| `common.md`: слои UI и каналы, ux — роль человека, «Новый UI-модуль — в саммари» | общий блок `dmg-ui` — те же три строки; фронт проекта (`frontend.md`) — «Знания проекта» общего блока u7 |
| developer, test-designer: «Примеры экранов — один мир, часы приложения» | `layer-code.md` § 5 |
| developer: «Каналы», «Фронт проекта» | основа ux «Что читаешь»; фронт — общий блок u7 |
| tech-lead: повторяющийся блок, форма действий, `visible` в фазах, доступ правом субъекта | `layer-review.md` § 2 |
| reviewer: правила `dmg-ui`, `frontend.md` § 6 | `layer-review.md` § 5–6, `layer-code.md` § 6; `frontend.md` § 6 — ссылка на навык и `docs/ux.md` |
| test-designer: `node_modules/dmg-ui/docs/reference/testing.md` | `layer-code.md` § 3, § 5 |
| security-auditor: разметка мимо `MdText` | `layer-access.md` § 3 (`TextBuilder`); запрет `MdText` — `UiCodeScanner` в `arch:check` (`frontend.md` § 5) |
| `acceptance.md`: альбом, взгляды ux и ui | основа приёмки ядра («Глазами пользователя» — материал tester, шаг 3 — ux, ui пакета слоя) + листы ux, ui, tester `dmg-ui`; прозрачность у product — осталась |
| `docs/guides/channels/index.md`: таблица «ситуация → гайд», ловушки (виджет выбирает канал, «не покрыто платформой») | основа ux — «Что читаешь», «Форма — полями и путём», «Выход» («не покрыто платформой»); `chat.md` — остался, ссылки из `ui.md`, `product-guidelines.md`, `docs/ux.md` |

Снятого без переноса нет.

## Хвосты

- `roadmap/dmg-ui-form.md` § 10 — роли `dmg-ui-author`, `dmg-ux` и `dmg:sync` в заготовке закрытого трека (статус «завершён 2026-12-02»): заготовка должна была уйти с работой — кандидат к хвосту трека У «живые заготовки `roadmap/`».
- `docs --check` не видит пути кодом — снятые пути пакета нашёл только поиск (как и предупреждал D-UI-163).
