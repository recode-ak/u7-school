# Реестр треков

> Статусы: `[ ]` — запланирован, `[~]` — в работе, `[x]` — завершён,
> `[?]` — **кандидат**: заготовка без папки трека (разбор есть, spec и plan нет).
> Кандидат не выбирается как трек. Когда текущий трек завершён, его предлагают
> пользователю на рассмотрение: создать трек (`/conductor:newtrack`) или отказаться.
> Исключение — кандидат в очереди [queue.md](./queue.md) при разрешении «да»: трек создаётся сам.
> Отказ или завершение трека-наследника — заготовка удаляется, запись снимается.

---


- [?] **Кандидат: сторис `dmg-ui` — трек 3 (`school` на новую форму), до контроллера `courses`; треки 1 (ядро) и 2 (каналы) завершены**
*Заготовка: [./roadmap/dmg-ui-stories.md](./roadmap/dmg-ui-stories.md)*

---

- [?] **Кандидат: раскладка проекта — четыре трека (`dmg-core` → `dmg-ui` → бэк u7-school → фронт u7-school), п. 5–8 очереди; до `gen`/`sync` и `courses`**
*Заготовка: [./roadmap/project-layout.md](./roadmap/project-layout.md)*

---

- [?] **Кандидат: `dmg-core` — `gen` и `sync` принимают виды и роли от пакетов (первый потребитель — `dmg-ui`: генератор кода UI, роль `dmg-ui-author`); после раскладки проекта (п. 8 очереди)**
*Заготовка: [./roadmap/dmg-gen-sync-ext.md](./roadmap/dmg-gen-sync-ext.md)*

---

- [?] **Кандидат: переход контроллеров на `dmg-ui` — `courses` → `peer-review` → `streams` → `learning`, затем `mentor`; трек на контроллер, после вехи `school`**
*Заготовка: [./roadmap/controllers-transition.md](./roadmap/controllers-transition.md)*

---

- [?] **Кандидат: структурный текст — блоки сообщения в `chat-ui` (заголовок, список, таблица, код), разбор markdown контента, «богатые» сообщения Telegram; отложен надолго (вне этапа 3, [roadmap.md](./roadmap.md)). Медиа и вложения — не входят**
*Заготовка: [./roadmap/dmg-ui-tg-rich.md](./roadmap/dmg-ui-tg-rich.md)*

---

- [?] **Кандидат: анкета заново — домен, UC, UI, миграция данных; после вехи `school`**
*Заготовка: [./roadmap/questionnaire-redesign.md](./roadmap/questionnaire-redesign.md)*

---

- [~] **Track: Раскладка u7-school — бэк и фронт: `platform/{kernel,domain,ui}`, `backend/<m>`, `frontend/school/{logic,chat}`, `runners/{assembly,u7-bot}`; форма `monorepo`, `dmg-core` `0.8.0`, `dmg-ui` `0.6.0`; старый UI — в раннер; приёмка документации, выкатка (треки 3 и 4 раскладки проекта, п. 7–8 очереди)**
*Link: [./tracks/u7-layout_20261125/](./tracks/u7-layout_20261125/)*
