# Вход для трека «Главное меню и `/start` на `dmg-ui`»

**Назначение:** что обязана учесть spec трека, который переводит главное меню и `/start` бота со старого механизма на `dmg-ui`. Отрезано от трека `mentoring-dmg-ui` (Нурболат, 2026-12-06): меню затрагивает все модули, трек `mentor` и без того большой. Этап 3, п. 3а [roadmap.md](../roadmap.md).

> Статус: **заготовка**, п. 15а [очереди](../queue.md): следующий после `mentoring-dmg-ui` (завершён 2026-12-07), до «анкеты заново» ([questionnaire-redesign.md](./questionnaire-redesign.md)). Так решил Нурболат 2026-12-06: новую анкету пишем при готовом меню, и мост сжимается по шагам.

---

## 1. Что сейчас

Сведения техразведки `dmg-tech-lead`, 2026-12-06. Пути даны от `runners/u7-bot/src`.

- **Меню и `/start`** — старый механизм:
  - `AppController` (`controllers/app/app-controller.ts`: «❓ Помощь», `/log_level`);
  - `core/ui-app.ts`, `core/u7-bot-ui-story.ts`;
  - кнопки меню дают мост-контроллеры `school`, `stream`, `course`, `learning`, `peer-review` и `mentor` (`bridge/bridge.const.ts`; «🛠️ Менторинг» — ментору школы и администратору).
- **Мост в целом:** `BotDispatcher`, `UpdateRoutes`, `Handoffs`, `LegacyExits`, `ChatWrites`, якоря `hold`/`bridge`, `bot-transport`, `bot-command-menu`, `json-bot-session-repo`, `BotRequestContext`/`UiEventContext` (C-DEBT-41).
- **Анкета** (`controllers/questionnaire/**`) остаётся на старом механизме до трека «анкета заново». Выход «Продолжить анкету» ведёт из беседы в старый механизм.

## 2. Что учесть в spec

- **Цель:** `/start` и меню — точка входа приложения UI. Мост-контроллеры перестают давать кнопки меню. На старом механизме остаётся только анкета, её открывает выход.
- **Долг:** C-DEBT-58 после `mentoring` переписан («остаток — главное меню и анкета», [debt/code.md](../debt/code.md)). Этот трек снимает меню, оставшееся гасит «анкета заново». C-DEBT-41 сужается до читателей анкеты.
- **Видимость кнопок** — по правам субъекта, как в мостах сейчас: «🎓 Моя учёба» видна при записях, «🛠️ Менторинг» — по `isSchoolMentor()` или админу; роль MENTOR записи не читается (C-DEBT-65).
- **Порядок и приоритет кнопок** сейчас задаёт `priority` у мостов. В `dmg-ui` его нужно задать явно и закрепить снимком.
- **Мёртвый код после `mentoring`** (ревью Ф5, 2026-12-07) — удалить попутно: `U7BotUiStory.formatDate`/`formatTime` (`core/u7-bot-ui-story.ts`), `truncateByWords` (`shared/string-utility.ts`) — читают только свои тесты; поля `UiAppBundle.mentorController`/`learningController` (`create-ui-app.ts`) читает только тест. Якоря мостов живут в двух файлах (`LEARNING_BRIDGE_ANCHOR` — `bridge.const.ts`, `STREAM_`/`MENTOR_BRIDGE_ANCHOR` — `bridge.codes.ts`); не выравнивать — уходят со снятием моста.
- **Машинная проверка TST-09** (третий повтор в ревью, DISC-OS-12; Автопилот, `q_04y5z8xgqi`): тесты схемы `params` и состава приложения в `*.ui-app.test.ts` ловит `arch:check` или тест-сканер — задача трека, меню переписывает эти тесты.
- **Тесты состава меню:** `core/ui-app.test.ts`, `create-ui-app.test.ts`, `ui/open-school-bot*.test.ts` — по TST-08.
- **Живые данные:** сессии `data/bot` со старыми путями меню не должны падать. Снимки `data/conversations/` — проверка `dmg-data-keeper`.

## 3. Долг в треке

Состав утвердил Нурболат 2026-12-06:

- **T-DEBT-16** — регистрация гостя проверена дважды. Старая регистрация (`ensure-registered.ts`) уходит вместе со старым `/start`, правила остаются только в `TelegramGuests`.
- **T-DEBT-18** — заглушка хаба школы и e2e `main-menu`/`transport` старого механизма уходят вместе со старым меню.
- **C-DEBT-65** — машинная проверка (`arch:check`): роль MENTOR записи не читается вне модуля `user`. Меню как раз решает, кому видна «🛠️ Менторинг».
- **По триггеру:** C-DEBT-60 (`#private`/`public` в `core/**`) — Место сужается при правке классов меню.
