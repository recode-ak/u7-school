# BotUiStory — Styleguide

**Назначение:** пользовательский сценарий внутри контроллера бота. Инкапсулирует логику одного сценария (каталог, карточка потока, запись и т.д.). Файл: `runners/u7-bot/src/controllers/<module>/stories/<story-name>.story.ts`.

---

## 1. Базовые классы

| Класс | Пакет | Назначение |
|---|---|---|
| `UiStory` | `runners/u7-bot/src/legacy-ui` | Канально-независимая базовая стори; объявляет подписки на доменные события (`getEventSubscriptions()`) |
| `BotUiStory<TAppMeta, TActor>` | `runners/u7-bot/src/legacy-ui` | Абстрактный сценарий бота (extends `UiStory`) |
| `U7BotUiStory` | `runners/u7-bot/src/core/u7-bot-ui-story.ts` | Специализация для U7-бота: `TAppMeta = U7BotAppMeta`, `TActor = U7BotActor` (`UserCaller<ReadonlyAr<UserAr>>`), добавляет `menuButtons` (кнопка меню), `contextHelp`, `/cancel` в pipe |

Контроллер, в котором живёт стори — см. [bot-controller.md](./bot-controller.md).

---

## 2. Ключевые правила

1. **Парсинг callback — деструктуризацией** `split(':')`, не по индексу `parts[1]!`:
   ```typescript
   const [cmd, streamId] = action.split(':');
   const [, studentId, streamId, stepId] = action.split(':'); // пропустить префикс
   ```
2. **`this.appApi`** — доменных модулей.
3. **Запрещено `as unknown as`** для результатов `dispatch` (legacy — `execute()`) и **`as any`** в моках — строгая типизация. Если TS ругается — проблема в типах команд/меты.
4. **Не дублируй UC** в своём модуле для фасадов других модулей — вызывай модуль на Def через `dispatchUc` (Def UC, актор — `caller`), немигрированный — через legacy `this.appApi.execute(...)`.
5. **Актор — `Caller`.** Абстрактный уровень (`runners/u7-bot/src/legacy-ui`): `TActor extends PersonCaller` (гость, пользователь, заместитель — на вырост). Бот: `U7BotActor = UserCaller<ReadonlyAr<UserAr>>` — регистрация гарантирована (`ensureRegisteredGuest`), нет пользователя — исключение `actorResolver`. Поля — `actor.user.uuid`, `actor.user.view().name`; актор уходит в `dispatch` как `caller` без повторного резолва. Чтение других пользователей — `findUser` (`U7BotUiStory`).
6. **Права — через API субъекта и Policy домена** (`actor.user.isMentor()`, `XPolicy.canY(actor.subject(), …)`) — та же логика, что в UC; не `roles.includes(...)`.
7. **Кросс-стори вызовы — через `this.cbFor(storyName, action, ...args)`**. Стори не импортируют другие стори напрямую. **Только в пределах одного контроллера** — `storyName` должен быть зарегистрирован в том же контроллере, что и текущая стори.
8. **Кросс-контроллерные переходы — через реестр `Routes` и готовые кнопки `buttons`.** `cbFor` работает только для стори того же контроллера. Чужие адреса бери из `Routes` (`runners/u7-bot/src/controllers/shared/routes.ts`), готовые кнопки — из `buttons` (`runners/u7-bot/src/controllers/shared/buttons.ts`): `buttons.mainMenu(text?)` возвращает `{ text, code }` (текст по умолчанию «↩️ Главное меню», можно переопределить), `Routes.app.mainMenu` — только адрес. `delegate.path` — всегда полный маршрут: относительный путь (`this.cb`/`this.cbFor`) префиксуется контроллером.

9. **Время — через зону** (правило выбора — D-90): `this.formatDate`/`this.formatTime`/`this.zone` из `U7BotUiStory` — зона школы; показа в личной зоне пользователя пока нет ([DISC-OS-3](../../roadmap/discussion.md)). Время — с подписью (`18:00 (UTC+5)`), дата — без. Локальные геттеры `Date` и `toISOString` для показа и разбора ввода не используются.

Живой образец стори на контракте «Диалог и Экран»: `runners/u7-bot/src/controllers/questionnaire/stories/fill.story.ts` (последний контроллер на сторис старого механизма); базовый класс с докой — `runners/u7-bot/src/legacy-ui/bot/bot-ui-story.ts`.

---

## 3. Обработка исключений

`try/catch` нужен **только** при специфичной реакции на ошибку: показать поля валидации, вернуть fallback, компенсирующее действие. Если стори просто вызывает `appApi.execute()` без реакции — `try/catch` НЕ нужен, ошибка пробросится в контроллер → `handleError` (см. [bot-controller.md](./bot-controller.md), §6).

Внутри catch можно вызвать `this.handleError(err)` — он возвращает `DialogResponse`-экран. Логируются `internal`/`unauthorized`/`default`; `validation`/`not-found`/`conflict`/`access-denied`/`bad-request` — нормальный поток, не логируются.

---

## 4. Тексты: `MdText` через `md`/`mdRaw`

Ответ стори — `DialogResponse` (`runners/u7-bot/src/legacy-ui/bot/types.ts`): семь декларативных полей — `screen`/`finalize`/`notify`/`newMessage` (влияние на чат), `awaitInput`/`release` (ввод), `delegate` (маршрут). Механика рендера принадлежит транспорту. Строится хелперами (§5), не литералами.

Все тексты (`screen.text`, `notify.text`, `finalize.text`) — тип `MdText`:

- **`md\`…${data}…\``** — интерполяция доменных данных экранируется автоматически. Точка в литеральной части пишется `\\.` (`\.` — невалидный JS-escape, backslash отбрасывается).
- **`mdRaw\`…\``** — только для полностью статичных литералов (весь текст пишется в MarkdownV2-нотации вручную).
- **Композиция** готовых `MdText` — только через `mdConcat`/`mdJoin` из `runners/u7-bot/src/shared/markdown.ts`: вложенная интерполяция `${fragment}` в `md`-шаблон экранирует уже-безопасный текст повторно.
- `confirm(text: MdText)` — confirm-хелпер принимает уже готовый текст.

Fail-fast: `assertDialogResponseMarkdownSafe(response)` (тесты, транспорт) роняет невалидный MarkdownV2. Живой образец: `runners/u7-bot/src/shared/markdown.ts` (+ тесты там же).

---

## 5. Хелперы ответов: `screen`/`ask`/`notify`/`warn`/`note`/`go`/`kb`/`btn`

Ответ стори — доменный язык («показать экран», «спросить», «предупредить», «уйти»), а не транспортные поля `DialogResponse`. Чистые билдеры живут в `runners/u7-bot/src/legacy-ui/bot/response-builders.ts` (экспорт `runners/u7-bot/src/legacy-ui`), на `BotUiStory` — тонкие `protected`-делегаты `this.screen(...)` и т.д. Возвращают те же структуры — контракт и транспорт не меняются.

| Хелпер | Возвращает | Назначение |
|---|---|---|
| `screen(text, keyboard?)` | `{ screen }` | Экран: текст + опц. клавиатура |
| `newMessage: true` (спред) | `{ screen, newMessage }` | Доставить экран новым сообщением |
| `ask(text, context, keyboard?)` | `{ screen, awaitInput }` | Спросить: экран + ожидание текстового ввода с контекстом |
| `notify(text)` | `{ notify }` | Уведомление поверх диалога, дефолтный тон транспорта 🔔 (без `kind`) |
| `warn(text)` | `{ notify, kind: 'warn' }` | Предупреждение поверх диалога — экран и ввод не трогает |
| `note(text)` | `{ notify, kind: 'info' }` | Инфо-заметка поверх диалога |
| `go(path)` | `{ delegate }` | Уйти: делегировать диалог по полному маршруту |
| `kb(rows, opts?)` | `KeyboardDescription` | Клавиатура: `isMultiple: false` по умолчанию, `{ multiple: true }` — многострочный выбор |
| `btn(text, code)` | `KbButton` | Callback-кнопка: нажатие шлёт `code` |
| `btnUrl(text, url)` | `KbButton` | Кнопка-ссылка (callback-код пуст) |

**Когда хелпер, когда спред, когда литерал:**

- **Стандартная реплика — всегда хелпер.** Ручные литералы `{ screen: { text, keyboard } }` и `keyboard: { rows, isMultiple }` в сторях запрещены (в т.ч. локальные kb-хелперы в стори — клавиатуру собирай через `this.kb`/`this.btn`).
- **Комбинации-редкости — спредом поверх хелпера:** `{ ...this.notify(текст), release: true }`, `{ release: true, ...this.screen(...) }`, `{ ...this.ask(...), release: true }`.
- **Новым сообщением — `newMessage: true` поверх `screen`:** `{ ...this.screen(текст, kb), newMessage: true }`. Транспорт не редактирует активный экран, а гасит его (текст сохраняется, клавиатура снимается, маркер «Вы выбрали: …» — чтобы по старому сообщению был виден ведущий к новому клик) и присылает новый — для пошаговой выдачи, где история сообщений часть UX (шаги обучения). Для просмотра пройденного (◀️/▶️ листание) — обычный `screen` (edit на месте).
- **Литерал `KeyboardDescription`** — только если клавиатура строится по частям доменной логикой с нетривиальным `isMultiple`-режимом (с комментарием почему не `kb(...)`).
- Билдеры чистые (аргументы → структура, без сессии/транспорта) — можно использовать вне наследников `BotUiStory` (контроллеры, ui-app) прямым импортом из `runners/u7-bot/src/legacy-ui`.

**Живые образцы** (мигрированные стори):

Клавиатура по частям — `runners/u7-bot/src/controllers/questionnaire/stories/fill.story.ts`:
```typescript
const rows: KbButton[][] = [];
if (typeof courseId === 'string') {
  rows.push([
    this.btn(continueText, Routes.questionnaire.resume(courseId)),
  ]);
}
rows.push([
  this.btn('⏭️ Прервать', Routes.questionnaire.fillCancel(questionnaireId)),
]);
```

Ожидание ввода (экран + `awaitInput` с контекстом) — `runners/u7-bot/src/controllers/questionnaire/stories/fill.story.ts`; фабрика `ask()` (`legacy-ui/bot/response-builders.ts`) осталась в ядре, прод-вызовов нет:
```typescript
const screen = renderActionResponse(response);
screen.awaitInput = { context: { questionnaireId: qId } };
return screen;
```

Комбинация со снятием ввода (спред) — `runners/u7-bot/src/controllers/questionnaire/stories/invite.story.ts`:
```typescript
return {
  ...this.screen(md`Анкета пропущена\\.`, this.kb([[buttons.mainMenu()]])),
  release: true,
};
```

---

## 6. Ввод пользователя: `awaitInput`/`release`

У `DialogResponse` два поля ввода: `awaitInput: { context?: unknown }` — диалог ждёт текст (path уже известен — это `dialog.path`), `release: true` — снять ожидание. `handleMessage(update, actor, session)` вызывается только при активном вводе; может вернуть `null` — «стори отказалась», тогда сообщение игнорируется.

Wizard (пошаговый ввод) — конечный автомат на `awaitInput`:

- Контекст со всеми собираемыми полями (`step`, обязательные `''`, необязательные `undefined`) живёт в `awaitInput.context`.
- Каждый шаг возвращает `awaitInput` с обновлённым контекстом (`step: N+1`).
- Поля со значениями по умолчанию: подсказка «По умолчанию: ...» + кнопки «Принять»/«Пропустить».
- **Выделяй переиспользуемые методы клавиатуры** в private-методы, если клавиатура показывается из нескольких мест.
- Финальный шаг (`#handleConfirm`) оборачивай в `try/catch`: при ошибке валидации покажи детали, верни `release: true`, предложи начать заново.

Также у стори:
- `handleCommand(update, actor, session): Promise<CommandReaction>` — команды в pipe (ФР-4). Дефолт `U7BotUiStory`: `/cancel` при активном диалоге стори — сброс себя + `stop{notify}`; `/start` — исключение-сторож (обрабатывает uiApp); прочее — `pass`. Доменные команды (например, `/log_level`) — override.
- `contextHelp(actor, session): Promise<MdText | null>` — контекстная справка активной стори для `/help`; `null` — общий справочник. Публичный мост uiApp → стори: спрашивается только активная стори.
- `menuButtons(actor): Promise<MenuButton[]>` — кнопка стори в главном меню (декларативные данные: `text`, `action`, `priority`, `description`; видимость может быть асинхронной — например, фасад); экран собирает uiApp, упавшая проверка скрывает кнопку + warn-лог.

---

## 7. Тестирование

См. [bot-test.md](./bot-test.md) — уровни и правила. Специфика unit-тестов сторис:

- **Актор:** `userActor({ uuid, roles })` (`runners/u7-bot/src/core/user-actor.test-kit.ts`) — `UserCaller` над `userSubject` (`@u7-scl/domain/user/testing`); чтения пользователей — ответы `getUser`/`getUsersByIds` в `dmgDispatch` кита.
- **Моки API:** `as unknown as <реальный тип>` (`StreamApiModule`, `U7BotApp`). Никаких `as any` и общих `test-helpers.ts` — каждый тест самодостаточен.
- **Локальный хелпер** внутри `describe` для одинаковых моков — допустим и поощряется.
- **Без вызовов API** (например, `menuButtons`) — `init()` не нужен.
- **MarkdownV2:** `assertDialogResponseMarkdownSafe(response)` после каждого `handle*`.

Живые образцы тестов на новом контракте: `runners/u7-bot/src/controllers/questionnaire/stories/fill.dialog.test.ts`, `runners/u7-bot/src/controllers/app/app-controller.test.ts`; базовые сценарии (awaitInput/release, delegate, /help, /cancel) — `runners/u7-bot/src/legacy-ui/bot/ui-app.test.ts`.

---

## 8. Структура файла

```
runners/u7-bot/src/controllers/<module>/stories/
  <story-name>.story.ts        — реализация
runners/u7-bot/tests/<module>/
  <story-name>.integration.test.ts — интеграционные тесты
runners/u7-bot/tests/e2e/
  <scenario>.e2e.test.ts       — E2E тесты
```

---

## Связанные styleguide-файлы

- [BotController](./bot-controller.md) — реестр сторис, префиксация кнопок, handleError
- [Ошибки](../../../node_modules/dmg-core/docs/reference/errors-result.md) — AppError, хелперы
- [Тестирование бота](./bot-test.md)
- [Архитектура bot-level](./bot-architecture.md)
- [DDD API](../../../node_modules/dmg-core/docs/reference/layers.md) — UseCase, Module
