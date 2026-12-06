# Вход для трека «Главное меню и `/start` на `dmg-ui`»

**Назначение:** что обязана учесть spec трека, который переводит главное меню и `/start` бота со старого механизма на `dmg-ui`. Отрезано от трека `mentoring-dmg-ui` (Нурболат, 2026-12-06): меню затрагивает все модули, трек `mentor` и без того большой. Этап 3, п. 3а [roadmap.md](../roadmap.md).

> Статус: **заготовка**. Идёт после `mentoring-dmg-ui`. Порядок относительно «анкеты заново» ([questionnaire-redesign.md](./questionnaire-redesign.md)) решит Нурболат.

---

## 1. Что сейчас

Сведения техразведки `dmg-tech-lead`, 2026-12-06. Пути даны от `runners/u7-bot/src`.

- **Меню и `/start`** — старый механизм:
  - `AppController` (`controllers/app/app-controller.ts`: «❓ Помощь», `/log_level`);
  - `core/ui-app.ts`, `core/u7-bot-ui-story.ts`;
  - кнопки меню дают мост-контроллеры `school`, `stream`, `course`, `learning`, `peer-review` (`bridge/bridge.const.ts`), после `mentoring` к ним добавится `mentor`.
- **Мост в целом:** `BotDispatcher`, `UpdateRoutes`, `Handoffs`, `LegacyExits`, `ChatWrites`, якоря `hold`/`bridge`, `bot-transport`, `bot-command-menu`, `json-bot-session-repo`, `BotRequestContext`/`UiEventContext` (C-DEBT-41).
- **Анкета** (`controllers/questionnaire/**`) остаётся на старом механизме до трека «анкета заново». Выход «Продолжить анкету» ведёт из беседы в старый механизм.

## 2. Что учесть в spec

- **Цель:** `/start` и меню — точка входа приложения UI. Мост-контроллеры перестают давать кнопки меню. На старом механизме остаётся только анкета, её открывает выход.
- **Долг:** C-DEBT-58 после `mentoring` переписан («остаток — главное меню и анкета», [debt/code.md](../debt/code.md)). Этот трек снимает меню, оставшееся гасит «анкета заново». C-DEBT-41 сужается до читателей анкеты.
- **Видимость кнопок** — по правам субъекта, как в мостах сейчас: «🎓 Моя учёба» видна при записях, «🛠️ Менторинг» — по `isSchoolMentor()` или админу; роль MENTOR записи не читается (C-DEBT-65).
- **Порядок и приоритет кнопок** сейчас задаёт `priority` у мостов. В `dmg-ui` его нужно задать явно и закрепить снимком.
- **Тесты состава меню:** `core/ui-app.test.ts`, `create-ui-app.test.ts`, `ui/open-school-bot*.test.ts` — по TST-08.
- **Живые данные:** сессии `data/bot` со старыми путями меню не должны падать. Снимки `data/conversations/` — проверка `dmg-data-keeper`.
