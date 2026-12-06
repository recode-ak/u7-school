# BotController — Styleguide

**Назначение:** контроллер Telegram-бота — реестр сторис, диспетчер callback/message, владелец префиксации кнопок и обработки ошибок. Базовый класс: `runners/u7-bot/src/legacy-ui/bot/bot-controller.ts`.

> Сжатие/разжатие UUID живёт не здесь, а в `BotTransport`. Общий разрез слоёв —
> см. [bot-architecture.md](./bot-architecture.md).

---

## 1. Иерархия контроллеров

```
BotController<TAppMeta, TActor>                        (legacy-ui, абстрактный)
  └─ U7BotController                                    (runners/u7-bot) — закрывает U7BotAppMeta + U7BotActor
       ├─ StreamBridgeController                       (runners/u7-bot) — мост `stream`: коды `stream:*` → экран `dmg-ui` по адресу
       ├─ SchoolBridgeController                       (runners/u7-bot) — мост `school`: «🏫 Школа» → беседа `dmg-ui`
       ├─ CourseBridgeController                       (runners/u7-bot) — мост `course`: код `course:*` → экран `dmg-ui` по адресу
       ├─ LearningBridgeController                     (runners/u7-bot) — мост `learning`: «🎓 Моя учёба» и коды `learning:*` → экран `dmg-ui` по адресу
       ├─ MentorBridgeController                       (runners/u7-bot) — мост `mentor`: «🛠️ Менторинг» и коды `mentor:*` → экран `dmg-ui` по адресу
       ├─ QuestionnaireController                      (runners/u7-bot) — реестр стори анкеты
       ├─ PeerReviewBridgeController                   (runners/u7-bot) — мост `peer-review`: «💬 Отзывы» и коды `peer-review:*` → экран `dmg-ui` по адресу
       └─ AppController                                (runners/u7-bot) — системные сценарии (/start, /help, сообщество)
```

- **`BotController`** (`runners/u7-bot/src/legacy-ui`) — базовый класс. Общие механизмы: префиксация кнопок, диспетчеризация в сторис, `handleError`.
- **`U7BotController`** (`runners/u7-bot/src/core/u7-bot-controller.ts`) — специализация для U7-бота: фиксирует `TAppMeta = U7BotAppMeta`, `TActor = U7BotActor` (`UserCaller`, см. [bot-ui-story.md](./bot-ui-story.md) §2 п. 5), добавляет систему меню (`menuButtons`, `errorExitRows`), `uiApp`.
- **Доменный контроллер** (`QuestionnaireController`, последний на сторис старого механизма) — тонкий реестр: объявляет `name` и массив `stories`, делегирует всю логику в `U7BotUiStory`.
- **`AppController`** (`runners/u7-bot/src/controllers/app/app-controller.ts`) — контроллер уровня приложения для сценариев, не привязанных к доменному модулю: кнопка «❓ Помощь», скрытая админ-команда `/log_level` (override `handleCommand`); сторис нет. Сообщество школы — экран на `dmg-ui` ([controller-to-dmg-ui.md](./controller-to-dmg-ui.md)). Системные коды `app:main-menu`/`app:help` перехватывает `U7BotUiApp.dispatch` — до контроллера они не доезжают.

---

## 2. Ключевые правила

1. **Контроллер тонкий.** Доменный контроллер — только `name` + `stories`. Вся логика сценария — в `BotUiStory`.
2. **Стори не знают имени контроллера.** Стори возвращают коды без префикса (`story:action`); контроллер на выходе добавляет префикс `name:` через `#prefixResponse`/`#prefixCode`. Сжатие/разжатие UUID — зона `BotTransport`, не стори и не контроллера.
3. **Один контроллер = один модуль** (кроме `AppController` — уровень приложения).
4. **Необработанные ошибки стори** перехватываются в `handleCallback`/`handleMessage` и идут в `handleError`.
5. **Кросс-контроллерные коды.** Код с префиксом другого контроллера (`app:main-menu`) проходит префиксацию без изменений (`#prefixCode` видит, что первый сегмент — не стори текущего контроллера). Для кросс-контроллерных переходов используй реестр `Routes` (`runners/u7-bot/src/controllers/shared/routes.ts`) и готовые кнопки `buttons.mainMenu(text?)` (`runners/u7-bot/src/controllers/shared/buttons.ts`). `delegate.path` — всегда полный маршрут `controller:story:action:...`: стори пишет относительный путь через `this.cb`/`this.cbFor`, контроллер префиксует его в `#prefixResponse`.

---

## 3. Конструктор и init

```typescript
init(resolve: TResolve): void  // eventBus + appApi + actorResolver (+ uiApp в U7); каскадно в стори
reset(): void                  // сброс временного состояния стори
```

`init()` вызывается при создании `UiApp` (каскадно из `UiApp.init()`); транспорт передаётся отдельным аргументом (`ProactiveSender`). `reset()` вызывает `reset()` у всех стори — `BotSession` и shortId здесь не сбрасываются (они в `BotTransport`).

Контроллер сохраняет зависимости:
- `this.appApi` — для межмодульных вызовов (`appApi.execute(...)`)
- `this.uiApp` — только в `U7BotController`: сбор меню и доступ к контроллерам (`uiApp.getController(name)`)

---

## 4. Обработчики

| Метод | Назначение |
|---|---|
| `handleCallback(data, actor, session)` | Снимает префикс стори, делегирует в стори, префиксирует коды ответа |
| `handleMessage(update, actor, session)` | Делегирует стори по `session.dialog.path`; `null` — стори отказалась |
| `handleCommand(update, actor, session)` | Pipe команд стори (активная первой): `pass`/`continue{notice}`/`stop{response}` |
| `menuButtons(actor): Promise<MenuButton[]>` (U7) | Сбор кнопок главного меню от стори (параллельно), префиксация + сортировка по приоритету; упавшая проверка скрывает свою кнопку + warn |

Диспетчеризация callback: ищет стори по префиксу `${story.name}:`. Если не найдено —
экран «⚠️ Неизвестная команда» + warn-лог. Все сигнатуры принимают `BotSession`.
`/start`, `/help`, `/cancel` и системные коды обрабатывает `U7BotUiApp` —
контроллеров они не касаются.

---

## 5. Префиксация кнопок

`handleCallback`/`handleMessage`/`handleCommand` (stop-ответ) возвращают ответ стори
(`DialogResponse`) **с уже добавленным префиксом** `name:` (`#prefixResponse`):
префиксуются клавиатуры `screen`/`info` и `delegate.path`. Механику рендера
(edit/send/finalize/retire) контроллер не знает — это транспорт.

- `story:action` → `name:story:action` (стори текущего контроллера).
- `app:main-menu` → без изменений (кросс-контроллерный код).

Сжатие UUID до ≤ 64 байт происходит позже, в `BotTransport` (`compressCommand`/
`shrink` на отправке, `expandAction` на входе callback). См.
[bot-architecture.md](./bot-architecture.md), §4.

---

## 6. handleError

Универсальный обработчик ошибок: ошибка — экран. Любое исключение контроллера или стори — internal: `logger.error` с `serializeError(err)` (`runners/u7-bot/src/shared/serialize-error.ts`) и общее сообщение «Произошла внутренняя ошибка» с клавиатурой `errorExitRows()`. Штатные отказы UC (`Result` с `AppError`) до `handleError` не доходят — их разбирает стори.

`handleError` возвращает `DialogResponse`-экран; тексты — `MdText` через `md` (см. [bot-ui-story.md](./bot-ui-story.md), §4). См. [errors.md](../../../node_modules/dmg-core/docs/reference/errors-result.md) для контракта `AppError`.

---

## 7. Тестирование

См. [bot-test.md](./bot-test.md) — уровни тестирования (unit сторис, интеграционные через BotTransport, E2E).

---

## Связанные файлы

- [BotUiStory](./bot-ui-story.md) — стиль написания сторис
- [Ошибки](../../../node_modules/dmg-core/docs/reference/errors-result.md) — `AppError`, `fromError()`
- [Тестирование бота](./bot-test.md)
- [Архитектура bot-level](./bot-architecture.md)
