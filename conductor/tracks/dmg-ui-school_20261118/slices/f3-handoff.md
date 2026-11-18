# Бриф среза: `dmg-ui` — выход сторис приёмнику вне набора UI (Ф3)

Фаза 3 трека `dmg-ui-school_20261118`. Закрывает ФР-18 (известная правка) и условие ФР-13 (переход из `dmg-ui` в старый механизм). Репо `~/dev/tools/dmg/dmg-ui`, база `v0.3.0` = `b0f3458`, тестов 4346. Потребитель порта — мост (Ф5); здесь проводки в раннере нет. Черновик — `dmg-tech-lead` (Opus, `high`), решения orchestrator — раздел «Решения orchestrator».

## Расхождения плана с кодом

1. **«`web-ui` не меняется» не выполнимо буквально при релизе.** `packages/web-ui/src/graph/page-graph-provider.test.ts:104,153-154` требует `PAGE_VERSION === version` из `package.json`, поэтому релиз `0.3.1` правит `packages/web-ui/src/page-channel.const.ts:5`. Так же связаны `UI_VERSION` (`packages/core/src/graph/ui-graph-provider.test.ts:503-512`), `CHAT_VERSION` (`chat-graph-provider.test.ts:267`) и `TELEGRAM_VERSION` (`telegram-graph-provider.test.ts:48`); у пакета одна версия (D-UI-1). Критерий уточнён: в `packages/web-ui` меняется только строка `PAGE_VERSION`.
2. **«До тега — по SHA».** `git+ssh://…#<sha>` ставится, только если коммит уже есть на GitHub, то есть после push `main`, а push — с подтверждения. `git+file://` bun не принимает (chronicle `K-20261028-ue18`). Новый коммит bun в кешированном клоне не видит (chronicle `K-20261114-w39q`): нужен `git -C ~/.bun/install/cache/<клон dmg-ui>.git fetch …`.
3. **Термин «владелец беседы» в плане и spec занят в пакете:** так называется `person`, uuid владельца беседы (`conversation.types.ts:274,324`). В пакете — «приёмник выхода».
4. **CHANGELOG в репо нет.** История — в сообщении релизного коммита (образец — `git show v0.3.0`) и в D-UI.

## Как сейчас: экран вернул выход → беседа открывает вход «в начало»

1. Код действия возвращает `exits.<имя>.with()` (хаб школы — `ui/open-school/src/school/school-hub.code.ts:22-23`). Ядро проверяет имя и данные выхода по схеме (`packages/core/src/runtime/action-run.ts:143-164`) и отдаёт исход `{ kind: 'exited', exit, data? }` (`outcome.types.ts:29`). Экземпляр закрывается там же (`screen-instance.ts:150`).
2. Решение принимает беседа: `ConversationOutcomes.settle`, ветка `exited` (`packages/chat-ui/src/conversation/conversation-outcomes.ts:141-143`) → `screens.home(trace, replies.exit(view, exit))`. Текст выхода — «подпись\n\nописание» из Def (`conversation-replies.ts:132-143`).
3. `ConversationScreens.home` (`conversation-screens.ts:191-202`) сбрасывает путь, берёт вход `spec.home` (по умолчанию `start`) и открывает новый экземпляр (загрузка экрана с UC), затем `present` → `replace` → `show(lead)`.
4. В беседу пишется новый живой экран (вход `start`), путь пуст, номер вырос; ссылки прежнего экрана остаются на старом номере.
5. Человек видит: прежнее сообщение правится на месте текстом «К потокам\n\nЧеловек пошёл выбирать поток школы.\n\n🏫 …» с кнопками хаба (в u7-school `start` = хаб). Тест — `conversation-outcomes.test.ts:714-726`; решения — D-UI-54, D-UI-48; таблица исходов — `docs/guides/channel-package.md:56`.

## Обход в раннере не решает задачу — фаза не сужается

| Обход | Почему не годится |
|---|---|
| Свой вход-заглушка в `ConversationsSpec.home` | `home` один на узел и обслуживает ещё четыре случая: экран снимка не восстановлен (`conversation.ts:250-251`), текст без экрана (`:259-260`), «В начало» вида отказа (`:374-376`), «Назад» и недекодированный адрес (`conversation-screens.ts:155-159,172-175`). Вход — всё равно экран `dmg-ui`: загрузка, UC, показ |
| `UiObserver` видит `exited` (`instance-records.ts:84`) | Только записывает; беседа всё равно открывает вход |
| Обёртка `MessengerPort` глушит показ после выхода | «Показ после выхода» узнаётся только по тексту — угадывание; живым остаётся хаб под новым номером, UC загрузки исполнены зря |
| Диспетчер перехватывает нажатие по `refs` снимка | Связь «действие → выход» живёт в коде экрана (`done`) — пришлось бы дублировать; экран живой в снимке — два живых экрана; внутренний формат снимка стал бы контрактом |
| Убрать выходы у хаба | Нарушает смысл исходов сторис (UI-04, UI-23); слова транспорта попали бы в набор UI (D-OS-1) |

Вывод: нужна правка `chat-ui`. Ядро (`packages/core/src`) не меняется: исход `exited` и закрытие экземпляра уже есть.

## Границы

**Правятся (`~/dev/tools/dmg/dmg-ui`):**
- `packages/chat-ui/src/conversation/conversation.types.ts` — типы `ConversationExit`, `ConversationExits`; поле `exits?` в `ConversationSpec` и `ConversationsSpec`.
- `packages/chat-ui/src/conversation/exit-handoff.ts` — новый класс `ExitHandoff`.
- `conversation-outcomes.ts` (ветка `exited`), `conversation-screens.ts` (метод `release`), `conversation-output.ts` (метод `release`), `conversation.ts` (сборка `ExitHandoff`), `conversations.ts` (`build` передаёт `spec.exits`), `conversation-log.ts` (причина `defect` — `operation: 'exit'`).
- `packages/chat-ui/src/index.ts` — экспорт **только типов** `ConversationExit`, `ConversationExits`.
- Тесты: `conversation-outcomes.test.ts`, `conversations.test.ts`.
- Документы: `docs/decisions.md`, `debt.md`, `docs/guides/channel-package.md` §4, `docs/guides/messenger-package.md` §2, §3, §11, `llms.txt`.
- Релиз: `package.json`, `README.md:33,92,100`, четыре константы версии: `packages/core/src/graph/ui-kinds.ts:11`, `packages/chat-ui/src/graph/chat-kinds.ts:14`, `packages/tg-bot/src/graph/telegram-graph.const.ts:7`, `packages/web-ui/src/page-channel.const.ts:5`.

**u7-school:** только ссылка на пакет в `package.json` (корень), `ui/open-school/package.json`, `runners/u7-bot/package.json`, плюс `bun.lock`. Проводка порта в раннере — Ф5.

**Не трогать:** `packages/core/src` (кроме `UI_VERSION`), `packages/web-ui` (кроме `PAGE_VERSION`), `packages/tg-bot/src` (кроме `TELEGRAM_VERSION`), `acceptance/`, `examples/`, `checks/`, `scripts/`; граф и правила `UI`, `CH`, `TG`; схему снимка (`conversation-snapshot.ts`, `version: 1`).

## Решения брифа

- **Р-1. Порт** — тип, поле необязательное:
  ```ts
  /** Выход сторис, отданный приёмнику вне набора UI. */
  type ConversationExit = {
    readonly peer: string;    // собеседник беседы
    readonly person: string;  // uuid владельца беседы
    readonly screen: string;  // id экрана (InstanceView.screen)
    readonly exit: string;    // имя выхода
    readonly data?: unknown;  // данные выхода, ядро проверило схемой
  };
  /** Порт проекта: приёмник выходов сторис вне набора UI. */
  type ConversationExits = {
    accept(exit: ConversationExit, trace: Trace): Promise<boolean>;
  };
  // ConversationsSpec.exits?: ConversationExits → ConversationSpec.exits?
  ```
  Форма — по образцу портов проекта в `ConversationsSpec` (`callers`, `people`, `peers`). Интерфейс с методом: мост Ф5 реализует его классом.
- **Р-2. Асинхронный, отказ — значением.** `true` — принял, приёмник уже показал своё; `false` — не принял. Бросок `accept` — дефект проекта: `log.defect({ operation: 'exit' }, error)` (имя без текста, ERR-07), дальше как при `false`: человек не остаётся на закрытом экране.
- **Р-3. Кто вызывает.** Класс `ExitHandoff` (`exit-handoff.ts`) получает `{ exits?, peer, person, log }`, метод `take(screen, outcome, trace): Promise<boolean>`. Порта нет — `false` без вызова. `ConversationOutcomes.settle`, ветка `exited`: сначала `take(...)`; `true` → `screens.release()`; `false` → `screens.home(trace, replies.exit(...))`, как сейчас. Порт вызывается **до** любого показа.
- **Р-4. Что пишет беседа при «принял».** `ConversationScreens.release()`: `path.reset()`, `detach()`. `ConversationOutput.release()`: `retire()` прежнего последнего сообщения места с нажатым; место очищено; `latest = false`, чтобы следующий показ не правил погашенное сообщение. Снимок — без `screen`, `path` и `draft`; `serial`, `refs`, `seen`, `notified` прежние. Схема не меняется. Беседа без экрана — то же состояние, что до первого входа.
- **Р-5. Что видит человек на прежнем сообщении.** Telegram: текст прежний, клавиатура заменена отключённой кнопкой с подписью нажатого (D-UI-67); ответ на нажатие — без текста. Мессенджер без правки (`windowed`): кнопки остаются. Свой экран приёмник показывает сам, новым сообщением.
- **Р-6. Ссылка погашенного экрана.** Кода не нужно: `onScreen` (`conversation-screens.ts:83-93`) даёт «Экран уже закрыт.», ядро не вызывается. Ссылки `open` (уведомление) и `home` («В начало» вида отказа) открывают экран, как раньше.
- **Р-7. `MessageHandle` в порт не идёт.** Место принадлежит беседе.
- **Р-8. Очередь.** `accept` исполняется в очереди собеседника и беседы: не зовёт `receive`/`deliver` того же узла для того же собеседника (взаимная блокировка) и не медлит — ответ на нажатие ждёт его. Строка гайда и D-UI-90.
- **Р-9. Только `chat-ui`.** У `web-ui` нет потребителя порта (D-UI-5). `tg-bot` кода не меняет.
- **Р-10. Номера.** `D-UI-90`, `DEBT-UI-45` (строку «Последний выданный ID» в `debt.md` поправить).
- **Р-11. Версия `0.3.1`** (патч): поле добавлено и необязательно, контракт не заморожен (D-UI-5).
- **Р-12. Жизнь порта после перехода.** В чистом `dmg-ui` выход ведёт во вход «в начало», порт не нужен. Кандидаты на постоянную жизнь — второе приложение UI в одном боте (связано с DEBT-UI-12) и внешний приёмник беседы (оператор, ассистент, оплата); потребителя нет. Поэтому — долг с триггером (решение Нурболата); кандидаты названы в D-UI-90.
- **Р-13. Документы пакета не упоминают u7-school, `conductor/`, «бриф», «фаза N», «ФР-N»** (`checks/track-references.ts`). Потребитель — «проект, переводящий бота на `dmg-ui` по частям».

**D-UI-90** (раздел «Мессенджеры», после D-UI-60):
> **D-UI-90. Выход сторис — приёмнику вне набора UI.** `ConversationsSpec.exits?: ConversationExits` — порт проекта `accept(exit, trace): Promise<boolean>`; `ConversationExit` — `{ peer, person, screen, exit, data? }`. На исходе `exited` беседа сначала спрашивает приёмник. `true` — живой экран погашен: путь сброшен, прежнее последнее сообщение места уходит (`retire` с нажатым), место пусто, положение сбито; вход «в начало» не открывается, на нажатие — ответ без текста. `false` или порта нет — как в D-UI-54. Бросок — `error` без данных и как при `false`. Ссылки погашенного экрана — «Экран уже закрыт.». Свой экран приёмник показывает сам, новым сообщением; сообщения беседы он не трогает, `MessageHandle` в порт не идёт. `accept` исполняется в очереди собеседника: не зовёт узел бесед того же собеседника и не медлит. Беседа без экрана — то же, что до первого входа. *Почему:* … *Отвергнуто:* … Порт нужен переходу — DEBT-UI-45; кандидаты на постоянную жизнь — второе приложение UI в одном боте, внешний приёмник беседы.

У D-UI-54 — пометка «*Уточнено D-UI-90: выход, принятый приёмником, вход «в начало» не открывает.*».

**DEBT-UI-45:**
> ### DEBT-UI-45: порт выхода сторис нужен только переходу на `dmg-ui`
> - **Место:** `ConversationsSpec.exits`, `ConversationExits`, `ExitHandoff` (`packages/chat-ui/src/conversation/`) — D-UI-90.
> - **Суть:** единственный потребитель — проект, переводящий бота на `dmg-ui` по частям: выход экрана отдаёт человека прежнему механизму UI. Когда все экраны переведены, выход ведёт во вход «в начало», и порт мёртв.
> - **Триггер:** у потребителя переведён последний экран прежнего механизма, а второго потребителя нет — порт, класс, тесты и строки гайдов удаляются, D-UI-90 получает пометку «заменено». Второй потребитель есть — запись закрывается без удаления.

## Шаги

0. **Orchestrator — до red-тестов:** D-UI-90 и пометка у D-UI-54 (иначе `checks/rule-catalog` покраснеет на ссылке `D-UI-90` в комментариях кода).
1. **`dmg-test-designer`** (Sonnet) — red-тесты (раздел ниже).
2. **Автор** (`general-purpose`, Opus) — Р-1…Р-9; экспорт типов; гайды и `llms.txt`.
3. **Долг** — DEBT-UI-45 и строка «Последний выданный ID».
4. **Гейт** — orchestrator: `bun run check` пакета; тестов ≥ 4346 + новые; `git diff b0f3458 -- packages/web-ui packages/core acceptance` пуст.
5. **Ревью** — `dmg-reviewer` (Opus, `high`).
6. **Релиз** — версии и README; коммит `release: v0.3.1 — …`. Push `main` и тега — с подтверждения Нурболата. После тега — `bun run smoke git+ssh://git@github.com/recode-ak/dmg-ui.git#v0.3.1`; в u7-school — `#v0.3.1` в трёх `package.json` (до push — нельзя поставить даже по SHA), fetch в кеш bun (`K-20261114-w39q`), `bun install`, `bun run check`; коммит с тегом и SHA пакета.

## Было → станет

**Код `chat-ui`**

| Было | Станет |
|---|---|
| `exited` → `screens.home(trace, lead)` | `ExitHandoff.take` → `true`: `screens.release()`; `false`, нет порта, бросок: `home`, как было |
| нет | `ConversationScreens.release()`, `ConversationOutput.release()` |
| `ConversationsSpec` без порта выхода | `exits?: ConversationExits` (и `ConversationSpec.exits?`) |
| `defect` — `refresh`, `notify` | плюс `exit` |

**UX (§9.1, серьёзного нет — решает orchestrator; включится в Ф5):**

| Где | Было (старый механизм) | Ф2 без порта | Станет (порт, мост Ф5) |
|---|---|---|---|
| Хаб: «📚 Потоки», «↩️ Главное меню» | хаб правится на месте в каталог или меню | хаб заново с «К потокам\n\nЧеловек пошёл выбирать поток школы.» — дефект | хаб остаётся с отключённой кнопкой нажатого, каталог или меню — новым сообщением ниже |
| Ответ на нажатие | — | без текста | без текста |

## Сохраняемое поведение

- Без порта всё как в v0.3.0 (D-UI-54, D-UI-48). Тест `conversation-outcomes.test.ts:714-726` без правок — он же сценарий «порт не задан».
- «Экран уже закрыт.» на ссылки не живого экрана; ровно один ответ на нажатие, последней операцией; текст без экрана → вход «в начало».
- Схема и версия снимка прежние.
- `checks/package-manifest.chat-ui.test.ts` — список рантайм-экспортов `dmg-ui/chat-ui` не меняется (новое — только типы).
- Приёмка «одна сторис — два канала» (`acceptance/channels-story.test.ts`) зелёная без правок.
- u7-school: `ui/open-school/src/school/school-hub.code.test.ts` (исходы `exited` хаба) не затронут.

## Red-тесты

`packages/chat-ui/src/conversation/conversation-outcomes.test.ts`, в `describe.each(MESSENGERS)`, рядом с тестом выхода (`:714`). Стенд `sceneOf` получает необязательный `exits` с журналом вызовов.
1. **Выход принят.** `accept` вызван один раз с `{ peer, person, screen: <id Desk>, exit: 'done' }`. Входа нет: «Лобби» не показано, `conversation.screen()` — `undefined`. `editing` — `retire <handle>` с нажатым «Завершить», затем `answer` без текста; `windowed` — без `show` и `update`.
2. **Выход не принят** (`false`) — итог как в `:714`, `accept` вызван.
3. **Ссылка погашенного экрана.** После принятого выхода прежняя ссылка даёт «Экран уже закрыт.»; `accept` и ядро больше не вызваны.
4. **Бросок `accept`** → `error` в логе (`operation: 'exit'`, имя без текста) и вход «в начало», как в `:714`.
5. **Вход после принятого выхода** (`enter`) — показ новым сообщением, погашенное не правится.
6. **Порт не задан** — существующий `:714`; нового теста нет (TST-08).

`packages/chat-ui/src/conversation/conversations.test.ts` — новый `describe('Conversations — выход сторис приёмнику')`, стенд `node()` с опцией `exits`:
7. **Порт узла доходит до беседы, данные выхода — в порт** (выход `created` учебного `taskList` с `{ taskId }`). Снимок в хранилище без `screen`. Новый узел на том же хранилище: нажатие прежней ссылки — «Экран уже закрыт.».

`tg-bot` — без нового теста: `retire` → отключённая кнопка закреплена тестами D-UI-67 (TST-08). Телеграм-сценарий моста — Ф5.

## Для Ф5 (потребитель)

- Мост реализует `ConversationExits` классом.
- После принятого выхода у беседы нет экрана, её текст откроет вход «в начало» — диспетчер сам помнит, чей экран живой.
- Ссылки `home` и `open` непогашенных сообщений снова открывают экран `dmg-ui`.
- `accept` не зовёт тот же узел и не ждёт общую очередь чата, в которой уже стоит (Р-8).
- Тексты выходов хаба человек увидит только при отказе приёмника — это описание для графа.

## Правила (ID)

- `dmg-core`: ERR-01, ERR-06, ERR-07, CODE-04, TST-04, TST-08, TST-09.
- `dmg-ui`: D-UI-1, D-UI-5, D-UI-34, D-UI-43, D-UI-48, D-UI-51, D-UI-54, D-UI-67.

## Документы пакета

- `docs/decisions.md` — D-UI-90 после D-UI-60; пометка у D-UI-54.
- `debt.md` — DEBT-UI-45; «Последний выданный ID» → `DEBT-UI-45`.
- `docs/guides/channel-package.md:56` — строка `exited`: приёмник принял — экран погашен, вход не открывается; иначе — вход «в начало».
- `docs/guides/messenger-package.md` — §2 (порт `exits`), §3 (пункт «Выход сторис приёмнику», Р-8), §11 (пункт чеклиста).
- `llms.txt` — в темы гайда «Пакет мессенджера» добавить «выход сторис приёмнику вне набора UI».
- `README.md` — `v0.3.0` → `v0.3.1` в релизном коммите.

## Критерии приёмки

1. `bun run check` в `~/dev/tools/dmg/dmg-ui` зелёный; тестов ≥ 4346 + 6, 0 fail.
2. `git diff b0f3458 -- acceptance packages/core/src packages/web-ui` до релизного коммита пуст; после — только `UI_VERSION` и `PAGE_VERSION`.
3. `conversation-outcomes.test.ts:714-726` и `checks/package-manifest.chat-ui.test.ts` без правок и зелёные.
4. В документах пакета нет `u7-school`, `conductor/`, «бриф», «Ф<N>» (`checks/track-references` зелёный).
5. `debt.md` — «Последний выданный ID: DEBT-UI-45»; в `decisions.md` есть D-UI-90 и пометка у D-UI-54.
6. Тег `v0.3.1` = `version` = четыре константы; `bun run smoke …#v0.3.1` зелёный (после push).
7. u7-school: три `package.json` на `#v0.3.1`, `bun run check` зелёный, тестов не меньше итога Ф2; в коммите — тег и SHA пакета.

## Решения orchestrator

- **Переход между механизмами — новым сообщением** (вариант A брифа, не правкой прежнего на месте): `MessageHandle` протёк бы в контракт платформы ради переходного выигрыша. UX — строка «было → стало» в `summary.md`; переиграть — средне (релиз пакета и мост).
- **«`web-ui` не меняется»** уточнено: при релизе меняется только `PAGE_VERSION` (одна версия пакета, D-UI-1).
- **До тега проект не ставится по SHA:** без push коммита нет на GitHub; push `main` и тег — одним вопросом Нурболату после ревью.
