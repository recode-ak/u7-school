# Реестр треков

> Статусы: `[ ]` — запланирован, `[~]` — в работе, `[x]` — завершён,
> `[?]` — **кандидат**: заготовка без папки трека (разбор есть, spec и plan нет).
> Кандидат не выбирается как трек. Когда текущий трек завершён, его предлагают
> пользователю на рассмотрение: создать трек (`/conductor:newtrack`) или отказаться.
> Исключение — кандидат в очереди [queue.md](./queue.md) при разрешении «да»: трек создаётся сам.
> Отказ или завершение трека-наследника — заготовка удаляется, запись снимается.

---


- [?] **Кандидат: главное меню и `/start` на `dmg-ui` — меню собирает приложение UI, мост-контроллеры перестают давать кнопки; после `mentoring`, до анкеты (п. 15а очереди)**
*Заготовка: [./roadmap/main-menu-dmg-ui.md](./roadmap/main-menu-dmg-ui.md)*

---

- [?] **Кандидат: переход контроллеров на `dmg-ui` — `courses` → `peer-review` → `streams` → `learning`, затем `mentor`; трек на контроллер, после вехи `school`**
*Заготовка: [./roadmap/controllers-transition.md](./roadmap/controllers-transition.md)*

---

- [?] **Кандидат: структурный текст — блоки сообщения в `chat-ui` (заголовок, список, таблица, код), разбор markdown контента, «богатые» сообщения Telegram; отложен надолго (вне этапа 3, [roadmap.md](./roadmap.md)). Медиа и вложения — не входят**
*Заготовка: [./roadmap/dmg-ui-tg-rich.md](./roadmap/dmg-ui-tg-rich.md)*

---

- [?] **Кандидат: перенос документации u7-school — `conductor/` (процесс), `docs/` (концепция), `roadmap/` (будущее); с треком п. 17 очереди**
*Заготовка: [./roadmap/docs-layout.md](./roadmap/docs-layout.md)*

---

- [?] **Кандидат: модуль «Мой профиль» — «Отзывы мне» (S08) и экраны о себе**
*Заготовка: [./roadmap/my-profile.md](./roadmap/my-profile.md)*

---

- [?] **Кандидат: анкета заново — домен, UC, UI, миграция данных; после вехи `school`**
*Заготовка: [./roadmap/questionnaire-redesign.md](./roadmap/questionnaire-redesign.md)*

---

- [?] **Кандидат: несколько курсов и школ одновременно; после `mentor`**
*Заготовка: [./roadmap/multi-enrollment.md](./roadmap/multi-enrollment.md), журнал — [./roadmap/deferred-features.md](./roadmap/deferred-features.md)*

---

- [?] **Кандидат: логика экрана — текст, граф, проверка (правило выбора состояния вместо `ui-spec.md`; пакет `dmg-ui`, проход по модулям)**
*Заготовка: [./roadmap/ui-screen-logic.md](./roadmap/ui-screen-logic.md)*

---

- [~] **Track: Хаб ментора на `dmg-ui` — модуль UI `mentoring` («🛠️ Менторинг»): мои потоки, итог и снятие, история шагов; прогресс студента — один экран; удаление старого `mentor`**
*Link: [./tracks/mentoring-dmg-ui_20261206/](./tracks/mentoring-dmg-ui_20261206/)*
