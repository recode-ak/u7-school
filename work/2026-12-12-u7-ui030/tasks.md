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
- [ ] ux, ui, tester → дополнения к основе `dmg-ui`
- [ ] Снять знание слоя UI «до навыка»: tech-lead, developer, reviewer, test-designer, security-auditor, `common.md`, `acceptance.md`
- [ ] Оглавления: `docs/product/index.md`, `people/index.md` — «Основа» на `dmg-ui`
- [ ] `docs/guides/channels/index.md` — снять, ссылки перевести
- [ ] Поиск путей кодом (D-UI-163); гейт `agent-gate`; коммит

## Приёмка
- [ ] Ревью работы целиком → reviewer (Opus) (`reviews/acceptance.md`)
- [ ] Свежий читатель → отдельная комната (`reviews/fresh-reader.md`)
- [ ] `bun run check` зелёный

## Закрытие
- [ ] Знание оседает → documentalist
- [ ] `summary.md` → менеджер
- [ ] Фасилитация и архив — на карту
