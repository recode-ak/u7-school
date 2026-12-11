# Задачи: «Уборка старого процесса в u7»

Состояние работы — отметки. Процесс — `docs/product/processes/refactoring.md` (поведение продукта сохраняется); карта — [work/maps/legacy-process.md](../maps/legacy-process.md). Входы: опись [legacy-inventory.md](../maps/legacy-inventory.md), фасилитация Т1 — [inputs-t1.md](./inputs-t1.md), задания [2026-12-11-legacy-process-removal.md](../2026-12-11-legacy-process-removal.md) пп. 2–3.

## Моделирование — `spec.md`

- [x] 1. Рамка → product: зачем, что обязано сохраниться (гейт `check`, справочное знание, скилы пакетов через `dmg:sync`, ссылки из нового формата), граница с треками К, UI и П; решения Нурболата 2026-12-12 — карта, «Решения» (архив — коммитом до удаления; pi — всё, кроме `.pi/skills`; процесс нейтрален к среде)
- [x] 2. Утверждение по саммари → человек (2026-12-12, через координатора)

## Проектирование — `plan.md`

- [x] 1. Целевая раскладка по `roadmap/dev-system.md` § 9: куда ложится каждый лист `process/` → tech-lead, documentalist
- [x] 2. Фазы: переносы → гейт и конфиги → удаление (после расклада) → документы под новый формат → приёмка документации → tech-lead, architect
- [x] 2а. Очередь u7 и `dmg-*`: записи, упирающиеся в платформу, — по правилу карты («Платформа — такой же продукт», «Очереди»); заявки — через треки К и UI (передаёт координатор). Делается в Ф3
- [x] 3. Расклад Нурболату до удаления: что, сколько, где останется ссылка
- [x] 4. Утверждение по саммари → человек (2026-12-12; расклад § 6 — «да»)

## Реализация

Фазы — по `plan.md` § 4; бриф — `briefs/<n>-<фаза>.md` в начале фазы.

### Ф1 Справочное
- [x] Бриф → tech-lead, documentalist
- [x] Перенос листов по `plan.md` § 3 (numbering, naming, rules, commands с platform-edit и гейтом, release, release-check, test-worlds, content); правки Т1 пп. 2–5, 12 → developer (Sonnet medium)
- [x] Ссылки нового формата (`AGENTS.md`, `docs/product/`, `docs/architecture/`, скрипты `@see`) — на новые адреса; гейт фазы → developer
- [x] Ревью фазы (замечание; правки — в Ф2) → reviewer (Opus)

### Ф2 Роли и conductor
- [x] Бриф → tech-lead, documentalist
- [x] Знание ролей проекта, `common.md`, `process/agents.md` и др., `workflow.md`, `queue.md`, `tracks.md`, `conductor/index.md`, скилов `architecture`, `questions`, `conductor-docs` → листы специалистов, процессы, `roadmap/` (Т1 п. 1)
- [x] `AGENTS.md` без скилов и привязки к среде: маршрут по путям
- [x] Ревью фазы (замечание; правки — коммитом после Ф3) → reviewer (Opus)

### Ф3 Живые документы
- [x] Очередь (2а): C-DEBT-78, D-DEBT-2, D-DEBT-35, C-DEBT-42 — работа платформы: пометка «заявкой через К/UI», в u7 остаётся только при обходе со сроком; D-DEBT-9, -15, -18, -29, DISC-OS-2, -5, -41, -42 — боль продукта, ждёт платформу: остаётся со ссылкой; список заявок — координатору
- [x] `README.md`, `llms.txt`, `docs/index.md`, `docs/` (кроме истории), активные `roadmap/` — без ссылок на старое (опись § 7); запись «где переход» в `AGENTS.md`, `roadmap/dev-system.md`
- [ ] Ревью фазы → reviewer (Opus)

### Ф4 Удаление, гейт и конфиги (после «да» на расклад `plan.md` § 6)
- [ ] 39 файлов архива — коммитит координатор в `main`; взять его коммит в ветку (cherry-pick) до удаления, иначе при слиянии они останутся в `main`
- [ ] Удаление по `plan.md` § 6 (+ `roadmap/model-effort-ab.md`, `agent-step-journal.md` — в agora по решению Нурболата, строки `roadmap/index.md`; правило `.gitignore` `conductor/archive/`; блок `dmg-core` в `AGENTS.md` — снять `instructions` из конфига и вести руками без «загрузи скил»); `package.json`, `doc-links.ts`(+тест), `agent-gate`(+тест), `.dmg/config.json`, `.claude/settings.json`; гейт
- [ ] Ревью фазы → reviewer (Opus)

### Ф5 Вне репо
- [ ] agora: ответ R-1, запрос о битых ссылках polis, обновление `projects/u7-school.md`, Автопилот пп. 8–9 (очередь, «Хвосты приёмки»), перенос `model-effort-ab`/`agent-step-journal` — тексты координатору
- [ ] Память агента о старом процессе — сверить и поправить

## Приёмка

- [ ] Полный гейт `bun run check`
- [ ] Ревью: справочное знание не потеряно, ссылки живые → reviewer (Opus)
- [ ] Свежий читатель без истории: контрольные вопросы «как сделать X» → Fable, high

## Закрытие

- [ ] Знание оседает → documentalist; запись «где переход и как найти старое» в `AGENTS.md`, `roadmap/dev-system.md`
- [ ] Итог `summary.md`
- [ ] Фасилитация — одна на карту
- [ ] Архив
