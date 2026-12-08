# Реестр треков

> Статусы: `[ ]` — запланирован, `[~]` — в работе, `[x]` — завершён,
> `[?]` — **кандидат**: заготовка без папки трека (разбор есть, spec и plan нет).
> Кандидат не выбирается как трек. Когда текущий трек завершён, его предлагают
> пользователю на рассмотрение: создать трек (`/conductor:newtrack`) или отказаться.
> Исключение — кандидат в очереди [queue.md](./queue.md) при разрешении «да»: трек создаётся сам.
> Отказ или завершение трека-наследника — заготовка удаляется, запись снимается.

---


- [?] **Кандидат: структурный текст — блоки сообщения в `chat-ui` (заголовок, список, таблица, код), разбор markdown контента, «богатые» сообщения Telegram; отложен надолго (вне этапа 3, [roadmap/stages.md](../roadmap/stages.md)). Медиа и вложения — не входят**
*Заготовка: [roadmap/dmg-ui-tg-rich.md](../roadmap/dmg-ui-tg-rich.md)*

---

- [?] **Кандидат: состояние из графа — для агента-разработчика: пути к коду у узлов, сжатие страниц, каталоги событий и ошибок на модуль (`dmg-core`, `dmg-ui`) — п. 18 очереди**
*Заготовка: [roadmap/state-for-agents.md](../roadmap/state-for-agents.md)*

---

- [?] **Кандидат: запросы к графу — `ls`, `show`, `impact`, `who-calls` в CLI `dmg-core` (D-81, этап 4) — п. 19 очереди**
*Заготовка: [roadmap/graph-queries.md](../roadmap/graph-queries.md)*

---

- [?] **Кандидат: `dmg-cli` — ручной вызов UC вместо `scripts/call-uc.ts` (C-DEBT-42) — п. 22 очереди**
*Заготовка: [roadmap/dmg-cli.md](../roadmap/dmg-cli.md)*

---

- [?] **Кандидат: `dmg-core` — чувствительное в хранилище повторов и логах (DEBT-8, DEBT-3) — п. 23 очереди**
*Заготовка: [roadmap/sensitive-replay-logs.md](../roadmap/sensitive-replay-logs.md)*

---

- [?] **Кандидат: аудит тестов u7-school по принципу «польза на тест» (T-DEBT-15): e2e раннера бота, два мира тестов, UC против Policy и Ar — п. 21 очереди**
*Заготовка: [roadmap/test-audit.md](../roadmap/test-audit.md)*

---

- [?] **Кандидат: модуль «Мой профиль» — «Отзывы мне» (S08) и экраны о себе — п. 24 очереди**
*Заготовка: [roadmap/my-profile.md](../roadmap/my-profile.md)*

---

- [?] **Кандидат: несколько курсов и школ одновременно; после `mentor`**
*Заготовка: [roadmap/multi-enrollment.md](../roadmap/multi-enrollment.md), журнал — [roadmap/deferred-features.md](../roadmap/deferred-features.md)*

---

- [?] **Кандидат: логика экрана — текст, граф, проверка (правило выбора состояния вместо `ui-spec.md`; пакет `dmg-ui`, проход по модулям)**
*Заготовка: [roadmap/ui-screen-logic.md](../roadmap/ui-screen-logic.md)*

---

- [ ] **Track: Зачисление в идущий поток (заявка с одобрением ментора) и возврат выбывшего студента ментором (D-DEBT-4, с ним D-DEBT-7, D-DEBT-12) — п. 20 очереди, ветка `stream-late-enrollment`**
*Link: [./tracks/stream-late-enrollment_20261208/](./tracks/stream-late-enrollment_20261208/)*
