# Задачи: «Подъём u7 на `dmg-ui` `v0.30.0` — ux, ui, tester дополнениями к основе `dmg-ui`»

Состояние работы — отметки. Процесс — рефакторинг; spec — [spec.md](./spec.md), план — [plan.md](./plan.md), журнал — [journal.md](./journal.md). Карта — [legacy-process.md](../maps/legacy-process.md).

## Моделирование — `spec.md`

- [x] 1. Рамка → product
- [ ] 2. Утверждение по саммари → человек (через координатора; не блокирует фазы — направление решено D-UI-163)

## Проектирование — `plan.md`

- [x] 1. Фазы, устройство, риски → tech-lead, architect
- [ ] 2. Утверждение по саммари → человек (через координатора; не блокирует)

## Реализация

### Ф1 Подъём и снятые пути
- [x] `#v0.30.0` во всех `package.json`, `bun.lock`
- [x] Ссылки на снятое из пакета: `AGENTS.md`, `frontend.md` § 6, `ui-module.md:9`, D-30, `tech-stack.md`, `roadmap/` (`debt.md`, `discussion.md` пакета)
- [x] Гейт `bun run check` (зелёный, 5553 теста); коммит

### Ф2 Основа слоя UI
- [x] ux, ui, tester → дополнения к основе `dmg-ui`
- [x] Снять знание слоя UI «до навыка»: tech-lead, developer, reviewer, test-designer, security-auditor, `common.md`, `acceptance.md`
- [x] Оглавления: `docs/product/index.md`, `people/index.md` — «Основа» на `dmg-ui`
- [x] `docs/guides/channels/index.md` — снять, ссылки перевести
- [x] Поиск путей кодом (D-UI-163); гейт `agent-gate` (полный check, зелёный); коммит. Остались по рамке: `.claude/settings.json`, `scripts/subagent-gate.ts` (сняты в `main` `39df86a69`); история — D-30, `tech-stack.md`, «Откуда» DISC, `roadmap/dmg-ui-form.md` (хвост)

## Приёмка
- [x] Ревью работы целиком → reviewer (Opus): принять после правок, 2 важных + 4 заметки — внесены (`reviews/acceptance.md`)
- [x] Свежий читатель → отдельная комната: 4 прямо / 6 собрал / 0 не нашёл, правки внесены (`reviews/fresh-reader.md`)
- [x] `bun run check` зелёный (после правок, 5553 теста)

## Закрытие
- [x] Знание оседает → documentalist: работа сама — правка знания; осевшее — `docs/product/`, `AGENTS.md`, `llms.txt`, `frontend.md`, `ui-module.md`, D-30, `tech-stack.md`, `dev-system.md`, `roadmap/debt/`; состояние не задето (`docs:gen --check` зелёный)
- [x] `summary.md` → менеджер
- [ ] Фасилитация и архив — на карту
