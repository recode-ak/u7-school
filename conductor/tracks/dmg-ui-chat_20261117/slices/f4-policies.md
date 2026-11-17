# Бриф Ф4: f4-policies — политики показа и представления

Репо: `~/dev/tools/dmg/dmg-ui`, база `a928174`. Базовая линия после Ф3 (проверено `bun test` на `a928174`): 1384 pass, 0 fail, 113 файлов, 14 снимков. Правила `rules.md` dmg-core — только там, где на них ссылаются документы пакета (ID — в разделе «Правила»). Образца нет: формы ниже — контракт для red-тестов и автора. Черновик — `dmg-tech-lead` (Opus), решения — orchestrator. Задача плана «Представления, политики, путь» идёт тремя авторскими шагами (B, C, D) и одним малым (E — переезд сверки и документы).

## Границы

- **Меняем:**
  - новый каталог `packages/chat-ui/src/view/**` (представление, реестр, сборщик показа);
  - `packages/chat-ui/src/conversation/**` — показ, политики, путь, снимок (новые `conversation-output.ts`, `conversation-path.ts`; правка `conversation.ts`, `conversation-screens.ts`, `conversation-outcomes.ts`, `conversation-input.ts`, `conversation-replies.ts`, `conversation.types.ts`, `conversation.const.ts`, `conversation-snapshot.ts`, `screen-fingerprint.ts`, `conversations.ts`);
  - `packages/chat-ui/src/dialog/**`: удаляются `dialog-views.ts`, `dialog-views.types.ts`, `dialog-replies.ts` (их роли — в `view/` и `conversation/`); правятся `dialog.ts`, `dialog.types.ts`, `dialog-channel.ts`, `dialog-renderer.ts`, `dialog-graph-provider.types.ts`, `index.ts` — только тип реестра и сборка (решение 1.6);
  - `packages/chat-ui/src/index.ts` (экспорты — шаг B);
  - `packages/chat-ui/testing/**`: `MemoryMessenger.chat(peer)` (решение 6.4), `example/example-dialog.views.ts` (тип реестра), переезд `dialog-story.test.ts` (шаг A4), `messengers/messengers-boundary.test.ts` (DEBT-UI-17, шаг A4);
  - `acceptance/channels-story.test.ts` — только тело `onDialog` (решение 6.2);
  - `checks/package-manifest.chat-ui.test.ts` — `DialogViews` → `ChatViews`;
  - тесты: новые в `view/`, `conversation/`; переезд `dialog/dialog.test.ts`, `dialog/dialog-steps.test.ts` (решение 6.3); правка ожиданий тестов Ф3, закреплявших «всегда новое сообщение» и «заметка на нажатие» (решение 6.5);
  - документы из раздела «Решения пакета и документы».
- **Не трогаем:**
  - ядро `packages/core/**` целиком (правка ядра не нужна — решение 4.6); страничный канал;
  - `packages/chat-ui/src/{message,limit,messenger}/**` — порт мессенджера и страж без изменений (`MessengerPort` без параметра типа — решение 1.8);
  - `dialog/dialog-delivery.ts`, `dialog/dialog-delivery.test.ts`, `dialog/dialog-resume.test.ts` — уведомления и снимок фасада остаются фазе уведомлений;
  - `testing/example/example-preview.test.ts` и `__snapshots__/**`; `packages/tg-bot/**`; `package.json`.
- **Снимки:** 14 совпадают байт в байт, имена тестов прежние: рендерер даёт ту же строку (решение 1.6), имя `DialogRenderer` сохраняется (Т10).
- **Граница с Ф5, Ф6, Ф10** — решение 7.
- **Текст в репо пакета:** нельзя «бриф», «Ф<N>», «фаза N», «ФР-N», «критерий N», «расхождение N», `conductor/`, `u7-school`, кириллические `Т-N`/`С-N` (`checks/track-references.ts:7-19`). Записи D-UI-N и `debt.md` — без них (вместо «Ф5» — «уведомления беседы»).
- **Слова мессенджеров** в `packages/chat-ui` запрещены (`checks/channel-word-scanner.ts:47-67`): `telegram`, `tg`, `whatsapp`, `slack`, `discord`, `viber`, `grammy`, `telegraf`, `baileys`, `twilio`, `webhook`, `keyboard`, `markup`, `mrkdwn`, основы `телеграм`, `ватсап`, `вотсап`, `слак`, `клавиатур`. Ядро не правится — его список не касается.
- **Ловушка сканера импортов** (DEBT-UI-5): слово `from` в обратных кавычках с текстом после него в JSDoc сканер принимает за импорт.
- **Безопасность:** состояние экрана в пути, последнее сообщение живого места и ключ истории — данные собеседника: только в снимке (доверенное хранилище), не в логе и не в тексте броска; ключ истории хранится хэшем (Т2).

## Решения брифа

### 1. Представление — `packages/chat-ui/src/view/`

1.1. **Вывод представления — сообщения без ссылок с вариантами-намерениями** (вопрос С1, рекомендация A). `Message` (`message/message.types.ts:28-38`) несёт `ref` — представление его выдать не может: ссылки ставит беседа (f2, «Риски → Ф4»). Поэтому свой тип вывода:

```ts
// view/view.types.ts
/** Вариант представления — намерение без ссылки; ссылку ставит беседа. */
export type ViewOption =
  | { readonly kind: 'action'; readonly name: string; readonly label: string }
  | { readonly kind: 'local'; readonly name: string; readonly label: string }
  | { readonly kind: 'back'; readonly label: string }
  | { readonly kind: 'retry'; readonly label: string }
  | { readonly kind: 'home'; readonly label: string };

/** Сообщение представления: текст и варианты-намерения; вид — как у `Message`. */
export type ViewMessage = {
  readonly kind: 'text';
  readonly text: FormattedText;
  readonly options: readonly ViewOption[];
};

/** Вывод представления экрана: одно сообщение или несколько; варианты — только у последнего. */
export type ViewOutput = ViewMessage | readonly ViewMessage[];

/** Полное представление экрана: вид в типах экрана и набор показа. */
export type ScreenRender<D extends AnyScreenDef> = (view: ScreenViewOf<D>, kit: ViewKit) => ViewOutput;

/** Текст тела по виду — короткая форма: одно сообщение с вариантами по умолчанию. */
export type ScreenText<D extends AnyScreenDef> = (view: ScreenViewOf<D>) => string;

/** След в истории: ключ — адрес экрана или значение из вида (шаг урока). */
export type HistoryKey<D extends AnyScreenDef> = 'address' | ((view: ScreenViewOf<D>) => string);

export type ScreenPresenterSpec<D extends AnyScreenDef> = {
  readonly render: ScreenRender<D>;
  /** Свои тексты отказов по коду из `catches`. */
  readonly caught?: CaughtTexts;
  /** Есть — экран остаётся в беседе следом в истории (решение 3). */
  readonly history?: HistoryKey<D>;
};

/** Представление экрана без генерика — так его хранит реестр. */
export type AnyScreenPresenter = {
  readonly def: AnyScreenDef;
  render(view: InstanceView, kit: ViewKit): ViewOutput;
  caught(code: string): string | undefined;
  /** Ключ истории вида; экран без следа — `undefined`. */
  history(view: InstanceView): string | undefined;
};
// CaughtTexts, NotificationRender, AnyNotificationPresenter — переезжают из dialog/dialog-views.types.ts без изменений.
```

- Вид `kind: 'text'` у `ViewMessage` — ради будущих видов сообщения (`MediaMessage`, f2 1.2): объединение расширится так же, как у `Message`.
- `ViewOption` заменяет внутренний `ViewOption` из `dialog/dialog.types.ts:58-65` (тот удаляется вместе с `DialogReplies`).

1.2. **Две фабрики `ScreenPresenter`** (`view/screen-presenter.ts`, переезд класса из `dialog/dialog-views.ts:27-56`):

```ts
export class ScreenPresenter<D extends AnyScreenDef> implements AnyScreenPresenter {
  /** Короткая форма — как сейчас: текст тела, варианты по умолчанию, свои тексты отказов. */
  static for<D extends AnyScreenDef>(def: D, text: ScreenText<D>, caught?: CaughtTexts): ScreenPresenter<D>;
  /** Полная форма: сообщение или список, варианты — скрыть, переставить, переподписать; след в истории. */
  static of<D extends AnyScreenDef>(def: D, spec: ScreenPresenterSpec<D>): ScreenPresenter<D>;
}
```

- `for` сохраняет сигнатуру `dialog-views.ts:37-43`: представления примера (`testing/example/*.view.ts`) и локальные представления тестов Ф3 не меняются; `for` — это `of` с `render: (view, kit) => kit.message(text(view))`.
- Единственное приведение `view as ScreenViewOf<D>` (D-UI-27) остаётся одно — внутри класса, для `render` и `history`.
- `NotificationPresenter` переезжает в `view/notification-presenter.ts` без изменения поведения (текст строкой): форма показа уведомления — фаза уведомлений.

1.3. **Набор показа `ViewKit`** (`view/view-kit.ts`) — что представление получает кроме вида:

```ts
export class ViewKit {
  /** Возможности мессенджера показа: лимиты — представлению (обрезать, разбить — `TextTrimmer`, `TextSplitter`). */
  readonly capabilities: MessengerCapabilities;
  /** Варианты по умолчанию: доступные действия, затем локальные (подписи из Def), затем «Назад», если путь не пуст. */
  readonly options: readonly ViewOption[];
  /** Сборщик показа создаёт набор на каждый показ. */
  constructor(capabilities: MessengerCapabilities, options: readonly ViewOption[]);
  /** Одно сообщение; строка — без стилей; варианты по умолчанию, если не заданы. */
  message(text: string | FormattedText, options?: readonly ViewOption[]): ViewMessage;
}
```

- Во вход — только тип (конструктор вызывает сборщик показа). Представление само решает, уложиться ли в лимит; не решило — страж обрежет с записью в лог (D-UI-39), как сейчас.

1.4. **Реестр «общее и перекрытие мессенджера» — `ChatViews`** (`view/chat-views.ts`; `DialogViews` из `dialog/dialog-views.ts:85-150` переезжает и переименовывается; вопрос С2, рекомендация A):

```ts
export class ChatViews {
  readonly set: AnyUiSetDef;
  /** Def вне набора или два представления одного Def — бросок (как сейчас). */
  static of(set: AnyUiSetDef, presenters: readonly (AnyScreenPresenter | AnyNotificationPresenter)[]): ChatViews;
  /** Новый реестр: представления пакета мессенджера перекрывают общие по `id`; прежний реестр не меняется. Def вне набора, два в одном слое — бросок. */
  over(presenters: readonly (AnyScreenPresenter | AnyNotificationPresenter)[]): ChatViews;
  screen(id: string): AnyScreenPresenter;          // нет — бросок с id (как сейчас)
  notification(id: string): AnyNotificationPresenter;
  /** id с представлением (общие и перекрытые, без повторов) — для рёбер `presents`. */
  presented(): readonly string[];
}
```

- Одно приложение мессенджера — один узел бесед — один реестр: проект собирает `exampleViews.over(tgViews)` для приложения Telegram и `exampleViews` — для остальных. Ключ по имени мессенджера не нужен: узел бесед и так обслуживает одно приложение (`ConversationsSpec`, `conversation.types.ts:325-348`).
- Перекрытие — в общих типах (`ViewMessage`); поля мессенджера поверх них — решение 1.8.

1.5. **Сборщик показа `ScreenComposer`** (`view/screen-composer.ts`, внутренний) — чистый класс «вид → показ» без беседы, ссылок и сервера; его же возьмут рендерер примеров и правило лимитов графа (Ф6):

```ts
/** Показ вида: сообщения без заметки перед видом и ключ истории. */
export type ComposedScreen = {
  readonly messages: readonly ViewMessage[];
  /** Ключ следа в истории как его дало представление; экран без следа — нет. */
  readonly history?: string;
};

export class ScreenComposer {
  constructor(views: ChatViews, capabilities: MessengerCapabilities);
  /** `back` — путь не пуст. Дефект представления (решение 1.5, п. 4) — бросок с id экрана, без данных вида. */
  compose(view: InstanceView, back: boolean): ComposedScreen;
}
```

Правила:
1. **Варианты по умолчанию** — как `DialogReplies.options` (`dialog/dialog-replies.ts:66-93`): доступные действия, затем доступные локальные, подписи из Def (`UiIds.findScreen`); плюс `{ kind: 'back', label: 'Назад' }` последним, если `back`.
2. **Вид в отказе** (`view.status === 'refused'`): представление не вызывается; одно сообщение — текст отказа (у `caught` — текст представления, как `dialog-replies.ts:58-63`), варианты `retry` («Повторить»), `back` (если путь не пуст), `home` («В начало»). Ключа истории нет.
3. **Шапка** заместителя и «только чтение» (`dialog-replies.ts:139-147`) — первым абзацем первого сообщения.
4. **Проверка вывода** (дефект представления — бросок): пустой список; больше `MAX_HANDLES` (32) сообщений; варианты не у последнего сообщения; вариант не из вариантов по умолчанию (сверка по виду и имени) или повтор варианта; пустая подпись. Подписи менять можно.
5. **Ключ истории**: `'address'` — `JSON.stringify(view.address)`; функция — её значение; хранится беседой хэшем (Т2).

1.6. **Что становится с прежним** (вопрос С1):

| было | станет |
|---|---|
| `DialogViews` (`dialog/dialog-views.ts:85-150`) | `ChatViews` в `view/chat-views.ts` + `over` |
| `ScreenPresenter`, `NotificationPresenter` (`dialog-views.ts:27-78`) | `view/screen-presenter.ts`, `view/notification-presenter.ts`; у экрана — `for` (прежний) и `of` |
| `DialogReplies.screen/options/refusal/header` (`dialog-replies.ts:49-93, 139-147`) | `ScreenComposer` |
| `DialogReplies.exit/field/confirm/join` (`dialog-replies.ts:96-136`) | `ConversationReplies` (тексты беседы, не представления) |
| `DialogReplies.notification/link` (`dialog-replies.ts:107-115`) | у фасада (`Dialog.notify`) до фазы уведомлений: `views.notification(id).text(data)` и подпись экрана из `UiIds` |
| `DIALOG_TEXTS` (`dialog-replies.ts:13-27`) | заметки — в `CONVERSATION_TEXTS`, подписи вариантов и шапки — в новом `VIEW_TEXTS` (`view/view.const.ts`): `retry`, `home`, `back`, `yes`, `no`, `skip`, `more`, `open`, `delegate`, `readOnly` |
| `ConversationReplies.screen/shown` (`conversation-replies.ts:49-74, 116-128`) — текст из `DialogReplies` | `ConversationReplies.screen(composed, view, serial, page)` — намерения → ссылки таблицы, раскладка «Ещё» у вариантов последнего сообщения; `shown` удаляется (отпечаток — от `ComposedScreen`) |
| `DialogRenderer` (`dialog/dialog-renderer.ts:10-27`) над `DialogReplies` | тот же класс и имя над `ScreenComposer`: сообщение — `текст\n\n[подпись] [подпись]`, сообщения — через `\n\n`; второй необязательный аргумент — возможности (по умолчанию — просторные, как `REPLY_CAPABILITIES`, `reply-messenger.ts:20-30`) |
| `ConversationSpec.replies: DialogReplies` (`conversation.types.ts:309`), `ConversationsSpec.views: DialogViews` (`:329`), `DialogSpec.replies` (`dialog.types.ts:52`), `DialogChannelSpec.views` (`dialog.types.ts:36`), `DialogGraphSpec.views` | `views: ChatViews` везде; сборщик показа строит беседа |

1.7. **Отпечаток показанного** (`screen-fingerprint.ts`, D-UI-46) считается от `ComposedScreen.messages` (с шапкой, без заметки перед видом, без ссылок): фрагменты и варианты (вид, имя, подпись) каждого сообщения по порядку. `ShownScreen`/`ShownOption` (`conversation.types.ts:214-224`) удаляются. Ключ истории в отпечаток не входит. Снимков бесед вне тестов нет (пакет не выпущен) — разовой пометки «Экран обновился.» на живых данных не будет.

1.8. **`MessengerPort<M>` сейчас не вводится** (вопрос С2). Перекрытие этой фазы — в общих типах; поля мессенджера (отключённая кнопка, цвет — Ф10) потребуют либо параметра типа `MessengerPort<M extends Message = Message>` и `ChatViews<M>`, либо необязательных полей, которые беседа переносит как есть. Обе формы добавляются без слома исходников; выбирает Ф10 на первом настоящем поле. Дорогу держим так: беседа строит `Message` из `ViewMessage` одним методом (`ConversationReplies.message`), а не россыпью.

### 2. Живое место и положение — `conversation/conversation-output.ts` (вопрос С3, рекомендация A)

2.1. **Отправка — отдельный класс `ConversationOutput`** (находка ревью Ф3 № 13: `ConversationScreens` совмещал жизнь экрана и отправку). Понятия:

- **Живое место** — сообщения последнего показа живого экрана или его шага: вида, вопроса поля, подтверждения, страницы «Ещё». Хранит: `handles` (сообщения показа, по порядку), `message` (последнее из них со ссылками — для `retire`), `history` (хэш ключа, если место показывает вид экрана со следом), `latest` (положение).
- **Положение** — живое место последнее в беседе: после его последнего сообщения в беседе ничего не появилось.
- **Сбивает положение:** любое сообщение беседы вне места (заметка, текст отказа сбора, «Сейчас не получилось…» узла не в счёт — Т18) и **любой сигнал, кроме `press`**: `text`, `attachment`, `enter`, `cancel`, `back` — собеседник что-то написал (команда входа, «отмена» и «назад» у мессенджеров — тоже сообщения; общая часть этого не различает). Уведомление сбивает положение тоже — вызов делает фаза уведомлений (метод `knock()` есть уже сейчас).
- Проактивный показ положения не сбивает: это показ в место.

```ts
export class ConversationOutput {
  constructor(parts: OutputParts, place?: PlaceJson);
  /** Начало сигнала: `press` — ссылка нажатого (для `chosen`) и сбор текста ответа; иное — положение сбито. */
  begin(signal: ConversationSignal): void;
  /** Конец сигнала: текст ответа на нажатие, если реакция его дала (2.5). */
  end(): string | undefined;
  /** Вид живого экрана в место: на месте или новым (2.2); `send` — по инициативе. */
  view(messages: readonly Message[], history: string | undefined, send?: SendOptions): Promise<void>;
  /** Шаг живого экрана (вопрос поля, подтверждение) в место: то же правило, ключа истории нет. */
  step(message: Message): Promise<void>;
  /** Заметка — новое сообщение вне места; положение сбито. */
  note(text: string): Promise<void>;
  /** Реакция на нажатие: у мессенджера с `pressAnswer` — текст ответа на нажатие, иначе заметка (2.5). */
  react(text: string): Promise<void>;
  /** Положение сбито извне (уведомление). */
  knock(): void;
  /** Место — для снимка (поля `LiveScreenJson`, 2.7). */
  toJSON(): PlaceJson;
}
```

2.2. **Показ в место** (`view`, `step`), по порядку:
1. **Защита следа:** место показывает вид экрана со следом (`history` есть) — новое содержимое правит его на месте, только если это вид того же живого экрана с тем же ключом (решение 3). Иначе — п. 4.
2. **Положение:** `latest` ложно или место пусто — п. 4.
3. **Число и вид сообщений совпали** (`handles.length === messages.length`, виды равны) — `update(peer, handles[i], messages[i], send)` по порядку. Первое `edited: false` (мессенджер прислал новое) — остальные части идут `show`, прежнее последнее сообщение — `retire` (Т7). Готово.
4. **Новыми:** прежнее последнее сообщение места с вариантами — `retire(peer, handle, message, chosen?)` (2.4); затем каждое сообщение — `show(peer, m, send)`. Порядок «сначала `retire`, потом `show`» — сообщения у собеседника не перемешиваются.
5. Место = новые `handles` (доставленные), `message` = последнее со ссылками, `history` = хэш ключа или нет, `latest = true`. Недоставка (`Undelivered`) — `warn` без данных, как сейчас (`conversation-log.ts:53-54`); при недоставке `update` место не меняется.
- Пустое сообщение (нет текста и вариантов) в порт не уходит — как `conversation-screens.ts:214-226`.
- Что правится на месте: нажатие на живом экране, который в беседе последний, — правка на месте, и при переходе на другой экран (`moved`), и при «Назад», и при вопросе поля и подтверждении («Да»/«Нет» правят место снова). После текста собеседника, команды и заметки — новое сообщение.
- У мессенджера без правки `update` сам даёт новое сообщение (`edited: false`, `memory-messenger.ts:80-93`) — «у мессенджера без правки всегда новое» выполняется без ветки в беседе.

2.3. **Экран из нескольких сообщений.** Представление возвращает список (1.1); варианты — у последнего (1.5 п. 4). Правка на месте — только при равном числе и видах (roadmap §5, «кандидат»); число изменилось — все новыми, прежнее последнее — `retire`. Заметка перед видом и шапка — в первом сообщении. Раскладка «Ещё» (`OptionLayout`, D-UI-47) — у вариантов последнего. Больше 32 сообщений — дефект представления (Т1).

2.4. **`retire(…, chosen)` — вид «после ухода» с подписью нажатого.** `message` — последнее сообщение места как показано (со ссылками и подписями прежних вариантов), `chosen` — ссылка сигнала `press`, если она среди его вариантов. Что сделать (убрать варианты, отключить, подписать «Вы выбрали: …») — решает мессенджер (D-UI-37, roadmap §4 «гашение экрана»); общая часть только сообщает. Своего «вида после ухода» у представления в этой фазе нет (Т19).

2.5. **Текст ответа на нажатие** (вопрос С5, рекомендация A). Реакции на нажатие, после которых экран не меняется, — «Такого варианта нет.», «Экран уже закрыт.», «Действие сейчас недоступно.» (без активного черновика) — идут `react`: у мессенджера с `capabilities.pressAnswer` — текстом `answer(peer, press, text)` (сообщения нет, положение не сбито — следующая правка снова на месте); без `pressAnswer` — заметкой, как сейчас. На каждое нажатие по-прежнему ровно один `answer`, последней операцией сигнала (толкование Ф3 A3 п. 2); у остальных исходов — без текста. Длину ответа режет страж по `pressAnswer` (D-UI-39).

2.6. **Проактивный показ** (перечитывание по событию) — тем же правилом 2.2 с `{ initiative: true }`: место последнее — `update` с инициативой (живой экран обновился на месте); нет — новым. Ф3 всегда слал новое (`conversation-screens.ts:204-207`).

2.7. **Снимок** — поля живого места в `LiveScreenJson` (место всегда при живом экране: при переходе на месте оно переходит к новому экрану), версия прежняя `1`, поля необязательные:

```ts
export type LiveScreenJson = {
  readonly serial: Serial;
  readonly instance: unknown;
  readonly shown: string;
  /** Сообщения живого места — последнего показа вида или шага (было: все сообщения экрана, последние 32). */
  readonly handles: readonly MessageHandle[];
  readonly page: number;
  /** Живое место последнее в беседе; нет — нет. */
  readonly latest?: boolean;
  /** SHA-256 ключа следа в истории, если место показывает вид экрана со следом. */
  readonly history?: string;
  /** Последнее сообщение места со ссылками — для `retire` после перезапуска (Т3). */
  readonly message?: Message;
};
```

- Снимок Ф3 без новых полей читается: не последнее — первый показ новым сообщением; накопленные `handles` дают «число не совпало» — тоже новым. Безопасно.
- Схема: `latest` — `v.boolean()`, `history` — 64 знака hex, `message` — схема `TextMessage` с пределами (фрагментов ≤ 1024, текст фрагмента ≤ 64 Ки, ссылка ≤ 2048, стили из `TEXT_STYLES`, вариантов ≤ `MAX_REFS`, `ref` — как в таблице, подпись ≤ `MAX_LABEL_LENGTH`).
- При переходе (`replace`, `conversation-screens.ts:264-266`) место не сбрасывается: `handles`, `message`, `latest` переходят к новому экрану, `shown`/`page` — новые.

### 3. След в истории по ключу

3.1. Представление объявляет след `history` (1.1); ключ — адрес (`'address'`) или значение из вида. Ядро о ключе не знает (roadmap §2 п. 9).

3.2. **Правило** (применяется в 2.2 п. 1):

| место показывает | новое содержимое | итог |
|---|---|---|
| вид экрана со следом, ключ K | вид того же живого экрана, ключ K | по положению: на месте, если последнее; иначе новым (вопрос С4) |
| вид экрана со следом, ключ K | вид того же экрана, ключ K′ ≠ K | новым; прежнее — `retire` (остаётся в виде «после ухода») |
| вид экрана со следом | другой экран, вопрос поля, подтверждение, страница «Ещё» другого владельца | новым; прежнее — `retire` |
| вид без следа или шаг | что угодно | по положению (2.2) |

- Мессенджер без правки — всегда новое (2.2).
- Ключ хранится SHA-256 (`crypto.subtle`, как отпечаток): ключ из данных (шаг урока) — данные собеседника, в снимок открытым текстом не идёт (Т2).
- Листание «Ещё» вариантов экрана со следом — вид того же экрана с тем же ключом: на месте.

### 4. Путь переходов и «Назад» — `conversation/conversation-path.ts` (вопрос С6, рекомендация A)

4.1. **Элемент пути — снимок экземпляра ядра** экрана, с которого ушли (`ScreenInstance.snapshot()`: адрес с параметрами, состояние, ревизия — `InstanceJson`, `packages/core/src/runtime/outcome.types.ts:103-107`). «Назад» поднимает его через `ScreenRuntime.restore` (`packages/core/src/runtime/screen-runtime.ts:47-67`): тот же адрес и состояние, данные загружаются заново, состояние не по схеме — начальное (D-UI-21). Модуль UI экрана в адресе (`набор/модуль/экран`) — переход между модулями возвращается так же, как внутри модуля.

```ts
export class ConversationPath {
  constructor(steps?: readonly unknown[]);           // из снимка; проверяет ядро при restore
  /** Уход с живого экрана `from` на экран `to` (id экранов). Правило 4.2. */
  leave(from: InstanceJson, to: string): void;
  /** Верхний элемент пути — снят; путь пуст — `undefined`. */
  pop(): unknown;
  /** Вход приложения, «В начало», выход сторис, экран не восстановлен, `resume`. */
  reset(): void;
  empty(): boolean;
  toJSON(): readonly unknown[];                      // старые первыми, ≤ MAX_PATH
}
```

4.2. **Когда путь меняется:**
1. `moved` и запись `open` (повтор, ссылка) на экран с **другим** id — снимок живого экрана в путь; на экран с **тем же** id (другие параметры: страница списка) — путь не меняется: листание списка путь не растит.
2. Экран цели уже есть в пути — путь обрезается до него (элемент и всё выше снимаются; цель открывается по `moved` заново, со своим состоянием по умолчанию). В пути нет двух элементов одного экрана и нет живого экрана — циклов нет (карточка → «К списку» → путь пуст).
3. Вход приложения (`enter`), «В начало» (`home`), выход сторис (`exited` → вход home), экран не восстановлен (снимок, адрес), `resume` — путь сброшен.
4. Предел — `MAX_PATH = 16` элементов; сверх — давний забыт (Т1).

4.3. **«Назад»** — сигнал `back` и вариант `back`:

```ts
// conversation.types.ts — новый вид сигнала (сигналы строит мессенджер)
| (SignalHead & { readonly kind: 'back' })
// RefEntry / RefTarget — два новых вида (перечислены явно, без утилит типов)
| { readonly ref: string; readonly kind: 'back'; readonly screen: Serial; readonly label: string }
| { readonly ref: string; readonly kind: 'home'; readonly label: string }
```

- Вариант «Назад» сборщик кладёт в варианты по умолчанию **всегда, когда путь не пуст** (1.5 п. 1), представление вправе скрыть или переставить (1.1). Сигнал `back` работает и без варианта.
- Запись `back` — только с живого экрана: `screen` ≠ номер живого — реакция «Экран уже закрыт.» (старый «Назад» не снимает чужой путь).
- Исполнение: черновик сброшен; `pop()` → `restore`; восстановлен — живой экран заменён без записи в путь (новый номер, ссылки прежнего показа этого экрана — «Экран уже закрыт.»), показ по 2.2 (нажатие варианта — на месте); не восстановлен — заметка «Прежний экран не восстановлен — начнём сначала.», вход home, путь сброшен (Т8).
- Сигнал `back` при пустом пути — живой экран показывается снова (как `cancel` без черновика), без заметки (Т8). `back` — не нажатие: ответа нет, положение сбито (2.1).

4.4. **Снимок:** `ConversationSnapshot.path?: readonly unknown[]` — необязательное поле, версия `1`; схема — `v.array(v.unknown())` с `v.maxLength(MAX_PATH)`, элементы проверяет ядро при `restore` (как `instance`, `conversation-snapshot.ts:113-120`). Состояние экрана в пути — данные собеседника: только в снимке.

4.5. **Перечитывание по событию** экранов пути не касается: элемент пути — не экземпляр, подписки у него нет; данные свежие при «Назад».

4.6. **Ядро не правится:** `InstanceJson` и `restore` уже дают «адрес и состояние»; помощник пути в ядро не выносится — сравнить не с чем до среза web (ФР-17): запись DEBT-UI-20 (раздел «Решения пакета и документы»).

### 5. Исходы ядра — таблица политик (`conversation-outcomes.ts`)

Исходы — `packages/core/src/runtime/outcome.types.ts:26-45`. «Место» — правило 2.2 (на месте, если живое место последнее и не защищено следом; иначе новым). «Ответ» — текст `answer` на нажатие (2.5); `—` — без текста.

| исход | что показывает беседа | сообщение | ответ | путь |
|---|---|---|---|---|
| `moved` | экран `address` новым экземпляром, прежний закрыт; адрес не декодирован — заметка «Прежний экран не восстановлен…» и вход home | место | — | 4.2 п. 1–2; при отказе адреса — сброс |
| `stayed` | вид заново (ревизия выросла) | место | — | — |
| `exited` | вход home; текст выхода (подпись и описание выхода из Def) — заметкой перед видом входа, одним сообщением (Т6) | место (экран без следа) / новым (со следом) | — | сброс |
| `confirm` | вопрос «подпись\n\nописание», «Да» / «Нет» | место (шаг) | — | — |
| `rejected` | черновик есть и поле из первого замечания есть — вопрос этого поля с текстом замечания; иначе — вид с текстом замечания | место (шаг / вид) | — | — |
| `refused` | вид с текстом отказа перед ним; у `caught` — текст представления | место | — | — |
| `stale` | вид (уже на новых данных) с заметкой «Экран обновился.» | место | — | — |
| `unavailable: disabled`, `readOnly` | реакция «Действие сейчас недоступно.» | нет / заметка | текст | — |
| `unavailable: closed` | реакция «Экран уже закрыт.» | нет / заметка | текст | — |
| `unavailable: unknown` | дефект беседы — бросок (ERR-06); у узла — `error` без данных | — | — (ответ без текста уходит, `finally`) | — |

Локальное действие (`LocalOutcome`): `changed` — вид, место; `rejected` — как выше; `refused` — вид с текстом отказа (экземпляр прежний), место; `unavailable` — как у действия.

Вид в отказе (загрузка не удалась, `status: 'refused'`): текст отказа, варианты «Повторить» (запись `open` того же адреса: тот же экран — путь не меняется), «Назад» (путь не пуст), «В начало» (запись `home`: вход home, путь сброшен).

Беседа, кроме исходов: неизвестная ссылка — реакция «Такого варианта нет.»; ссылка чужого экрана (`action`/`local`/`confirm`/`back`) — реакция «Экран уже закрыт.»; устаревшая ссылка локального — вид с «Экран обновился.» (как Ф3, `conversation.ts:274-289`); шаг черновика не к месту при активном черновике — вопрос заново с «Действие сейчас недоступно.» (как Ф3, `conversation-input.ts:100-107`); без черновика — реакция.

### 6. Сторис на двух подставных мессенджерах, приёмка, фасад (вопрос С7, рекомендация A)

6.1. **Сторис** — `git mv packages/chat-ui/testing/dialog-story.test.ts packages/chat-ui/testing/conversation-story.test.ts`, переписать на `Conversations` + `MemoryConversationStore` с `describe.each` по `MemoryMessenger.editing()` и `MemoryMessenger.windowed(clock)`; представления — один `exampleDialogViews`, код экранов — `exampleCodes()`. Шаги 0–10 прежние; что меняется:
- нажатие по подписи — помощник теста: ищет вариант в последнем сообщении живого места через `MemoryMessenger.chat(peer)`, при нужде листает «Ещё» (на `windowed` у списка 6 действий и локальное при `options.max = 3`);
- уведомления (шаги 9–10, `dialog-story.test.ts:204-222`): узел бесед уведомления не доставляет — `UiNotifier` получает в тесте записывающую `NotificationDelivery`; проверяются имя уведомления, получатель и ссылки, а не текст во входящих. Текст уведомления в беседе возвращается в сторис с уведомлениями беседы; до тех пор его проверяет `dialog-delivery.test.ts` через фасад;
- ожидание — `conversations.settled()` и `bus.delivered()`, без опроса `Bun.sleep` (`dialog-story.test.ts:93-107`, TST-04);
- лог операций (кто, по какой цепочке читает) — прежние проверки; номера запросов — от счётчика теста, «Ещё» тоже берёт след (один след на сигнал), поэтому номер запроса B (`request:r-4`) берётся из записи сигнала, а не из счёта.
- Ссылки на файл: `docs/guides/channel-package.md:136`, `docs/guides/story-screen-notification.md:127` (иначе `DocsLinkChecker` красный).

6.2. **Приёмка «одна сторис — два канала»** (`acceptance/channels-story.test.ts:97-126`): тело `onDialog` → беседа (`Conversations`, `MemoryMessenger.editing()`, доставка уведомлений — пустая заглушка); имена тестов, `onPages`, сравнение записей исходов и состояния — прежние. Зелёная после каждого шага: шаги B–D её не трогают (фасад жив), переезд — в A4.

6.3. **Тесты политик фасада переезжают в беседу** (TST-08, переезд, а не копия):
- `git mv packages/chat-ui/src/dialog/dialog.test.ts packages/chat-ui/src/conversation/conversation-outcomes.test.ts` — переписать таблицей исходов (решение 5) на `describe.each` двух мессенджеров; сценарии 12 прежних тестов — по списку «старый тест → где» в отчёте A2;
- `git mv packages/chat-ui/src/dialog/dialog-steps.test.ts packages/chat-ui/src/conversation/conversation-steps.test.ts` — четыре сценария на `Conversation` с `MemoryMessenger`;
- дубли из DEBT-UI-16 (три теста `dialog.test.ts`) уходят с этим переездом.

6.4. **`MemoryMessenger.chat(peer)`** (`testing/messengers/memory-messenger.ts`) — беседа глазами собеседника: сообщения по порядку появления с последним содержимым, признак ухода и `chosen`; тесты проверяют видимое, а не «правка или новое», где это неважно:

```ts
export type ChatLine = { readonly handle: MessageHandle; readonly message: Message; readonly edits: number; readonly retired: boolean; readonly chosen?: string };
chat(peer: string): readonly ChatLine[];
```
Состав входа `dmg-ui/chat-ui/testing` не меняется (тип `ChatLine` — во вход как тип).

6.5. **Тесты Ф3 с ожиданием «всегда новое сообщение» или «заметка на нажатие»** (`conversation.test.ts`, `conversations.test.ts`, `conversation-input.test.ts`) правятся только там, где ожидание закрепляло временное поведение Ф3 (решение 8 брифа Ф3): число `sent` у `editing`, `via: 'show'` у повторного показа, заметка на нажатие у `editing` (теперь текст ответа). Список правок — в отчёте A2 построчно; ослаблять другие ожидания нельзя.

6.6. **Фасад после фазы** — только уведомления и снимок: `Dialog`, `DialogChannel`, `DialogDelivery`, `ReplyMessenger` живут, их тесты — `dialog-delivery.test.ts` (4) и `dialog-resume.test.ts` (4) без правок; `dialog-graph-provider.test.ts` (3) — одна правка имени реестра. Удаление фасада — с уведомлениями беседы (DEBT-UI-16 сужается). `ReplyMessenger` (`edit: false`) переживает правки показа: `update` у него — новая реплика (`reply-messenger.ts:54-60`), число реплик не меняется.

6.7. **DEBT-UI-17 гасится** (его триггер — «беседа получает собственные сценарии на двух подставных мессенджерах», `debt.md:89-92`, срабатывает здесь): в `testing/messengers/messengers-boundary.test.ts` удаляются дубли (схема и круг JSON наборов, журналы сценария, `windowed` через страж); «подставные мессенджеры различимы тестом возможностей» остаётся (именованный тест Ф2); в `limited-messenger.test.ts` — запись с `limit: 'text'`, повторяющая тест точного `meta`. Список — в отчёте A4.

### 7. Граница с Ф5, Ф6, Ф10

- **Ф5 (уведомления):** доставка уведомления беседы, ссылки-варианты (`Conversation.link` — без изменений), отсев с пределом, недоставка, «экран после уведомления — новым сообщением» (вызов `ConversationOutput.knock()` после доставки — метод есть), форма вывода `NotificationPresenter` (сейчас строка), удаление фасада, `DialogDelivery`, `inbox`, `ReplyMessenger`, DEBT-UI-10 и DEBT-UI-16; возврат текста уведомления в сторис. Здесь не делаем ничего из этого. Опора Ф5: `knock()`, `ChatViews.notification`, путь (переход по ссылке уведомления — по правилу 4.2 п. 1).
- **Ф6 (граф):** поставщик на несколько приложений и ребро `presents` от реестра каждого приложения (`ChatViews.presented()` — общие и перекрытые), правило «пример укладывается в лимиты мессенджера приложения» — `ScreenComposer.compose` с возможностями приложения и `MessageFit`, рендер примеров с возможностями (`DialogRenderer(views, capabilities)`). Здесь — только тип реестра в `DialogGraphProvider` (`dialog-graph-provider.ts:32`), своих правил нет; переименование `Dialog*` (рендерер, имя канала, привязка примера) — тоже не здесь (Т10).
- **Ф10 (перекрытие под Telegram):** `ChatViews.over` с представлением пакета мессенджера и поля мессенджера поверх общих типов (1.8); снимки обоих представлений. Здесь механизм перекрытия проверяется на общих типах.
- **Ф8 (Telegram):** порт — прежний; `retire` получает последнее сообщение места и `chosen`, ответ на нажатие — с текстом реакции; команды (`/start`, `/cancel`) — сигналы, сбивающие положение.

### 8. Раскладка и входы

```
packages/chat-ui/src/view/
  view.types.ts            ViewOption, ViewMessage, ViewOutput, ScreenRender, ScreenText, HistoryKey, ScreenPresenterSpec, CaughtTexts, NotificationRender, AnyScreenPresenter, AnyNotificationPresenter
  view.const.ts            VIEW_TEXTS
  view-kit.ts              ViewKit
  screen-presenter.ts      ScreenPresenter (git mv из dialog/dialog-views.ts)
  notification-presenter.ts NotificationPresenter
  chat-views.ts            ChatViews (бывший DialogViews)
  screen-composer.ts       ScreenComposer, ComposedScreen (внутренний)
  + тесты рядом
packages/chat-ui/src/conversation/
  conversation-output.ts   ConversationOutput (живое место, положение, retire, реакции)
  conversation-path.ts     ConversationPath
  conversation-outcomes.test.ts  (git mv dialog/dialog.test.ts)
  conversation-steps.test.ts     (git mv dialog/dialog-steps.test.ts)
  conversation-show.test.ts      положение, несколько сообщений, след в истории, перекрытие
  conversation-path.test.ts      путь и «Назад»
packages/chat-ui/src/dialog/
  dialog-views.ts, dialog-views.types.ts, dialog-replies.ts — удаляются
packages/chat-ui/testing/
  conversation-story.test.ts     (git mv dialog-story.test.ts)
```

- **`dmg-ui/chat-ui`**, значения: 18 — `DialogViews` заменён на `ChatViews` (`checks/package-manifest.chat-ui.test.ts:9-28`). Типы: `ViewOption`, `ViewMessage`, `ViewOutput`, `ScreenRender`, `ScreenText`, `HistoryKey`, `ScreenPresenterSpec`, `CaughtTexts`, `NotificationRender`, `ViewKit` (тип). Внутренние: `ScreenComposer`, `ConversationOutput`, `ConversationPath`, `VIEW_TEXTS`.
- **`dmg-ui/chat-ui/testing`** — 4 значения прежние; тип `ChatLine`.
- Экспорты — прямо из файлов в `src/index.ts`; `index.ts` в `view/` не заводится; `dialog/index.ts` реэкспортирует представления из `view/` до удаления фасада или `src/index.ts` берёт их из `view/` напрямую (выбор автора). Новый каталог зону сканера получает сам (`checks/core-import-scanner.ts:199-236`).

## Шаги

Коммит — на каждый шаг с зелёным `bun run check`; red-тесты входят в коммит шага, который их закрывает. `dmg-test-designer` вызывается четыре раза. Каждый автор — `general-purpose` с выжимкой правил (раздел «Правила») и этим брифом.

1. **A1 — `dmg-test-designer`: red-тесты представлений** (раздел «Red-тесты», п. 1–3). Готово, когда красные именно они; 14 снимков зелёные.
2. **B — автор: представления.** `view/**`; `ChatViews` с `over`, `ScreenPresenter.for/of`, `ViewKit`, `ScreenComposer`; `DialogRenderer` над сборщиком; `ConversationReplies` над `ComposedScreen`; отпечаток от `ComposedScreen`; `views: ChatViews` в спеках беседы, узла, фасада, графа; удалить `dialog-views*.ts`, `dialog-replies.ts`; `VIEW_TEXTS`; экспорты; D-UI-50. **Политика показа не меняется** (всё ещё новым сообщением), «Назад» не появляется (путь всегда пуст), «В начало» в виде в отказе — появляется. Объём: ~350 строк, минус ~250. Снимки — байт в байт. Коммит; `bun run smoke git+file://$PWD#<sha>` — `smoke: ok`.
3. **A2 — `dmg-test-designer`: red-тесты политик** (п. 4–6): `conversation-show.test.ts`; `git mv` `dialog.test.ts` → `conversation-outcomes.test.ts` (таблица исходов); `MemoryMessenger.chat`; строки схемы снимка; правка ожиданий Ф3 по 6.5 со списком.
4. **C — автор: политики.** `ConversationOutput` (живое место, положение, `update`/`show`/`retire`, реакции и текст ответа, проактивный показ на месте), след в истории, таблица исходов (выход заметкой перед входом, «В начало», реакции), поля места в снимке и схема; `ConversationScreens` без отправки; D-UI-51, D-UI-52, D-UI-54. Объём: ~450 строк. Коммит.
5. **A3 — `dmg-test-designer`: red-тесты пути** (п. 7–8).
6. **D — автор: путь и «Назад».** `ConversationPath`, сигнал и запись `back`, запись `home` уже есть с C — сверить, «Назад» в вариантах по умолчанию, путь в снимке и схеме, сброс входами; D-UI-53; DEBT-UI-20. Объём: ~250 строк. Коммит.
7. **A4 — `dmg-test-designer`: переезд сверки** (п. 9–11): сторис (`git mv` → `conversation-story.test.ts`, два мессенджера), приёмка на беседе, `dialog-steps.test.ts` → `conversation-steps.test.ts`, DEBT-UI-17 (удаление дублей). Ожидается зелёным на коде D; красное — находка автору E.
8. **E — автор: сверка и документы.** Правки по находкам A4 (если есть); D-UI-48 уточнить; `debt.md` (DEBT-UI-16 сузить, DEBT-UI-17 удалить); гайд `channel-package.md` §4, §5, §10, §11; `story-screen-notification.md:127`; README, `llms.txt`; шапка `src/index.ts`. Объём: ~50 строк кода и документы. Коммит; `smoke: ok`. Orchestrator вправе слить A4 и E в один коммит.
9. **F — `dmg-reviewer`:** формы совпадают с брифом; сторис и приёмка зелёные на двух мессенджерах; снимки байт в байт; тесты фасада уведомлений не тронуты; в логе нет данных; слов мессенджеров и трека нет; правки ожиданий Ф3 — только по 6.5. Затем правки и коммит.

Перед ревью — аудит безопасности (`dmg-security-auditor`): новые данные собеседника в снимке (путь, последнее сообщение места, хэш ключа), сигнал `back`, записи `back` и `home` — Т17.

## Red-тесты (для `dmg-test-designer`)

**A1 — представления** (`MemoryMessenger.editing()`/`windowed` — только их `capabilities`; учебный набор и локальные Def)

1. `src/view/chat-views.test.ts` (новый; у `DialogViews` своего теста не было):
   - «представление экрана и уведомления по id; нет — бросок с id»;
   - «Def вне набора или два представления одного Def в слое — бросок»;
   - «over: представление мессенджера перекрывает общее по id, остальные общие; прежний реестр не изменился»;
   - «over: Def вне набора или два в слое — бросок»;
   - «presented — id общих и перекрытых без повторов».
2. `src/view/screen-composer.test.ts` (новый):
   - «варианты по умолчанию — доступные действия, затем локальные, подписи из Def»;
   - «путь не пуст — «Назад» последним; пуст — нет»;
   - «ScreenPresenter.for — одно сообщение с вариантами по умолчанию: текст как прежде»;
   - «представление скрывает и переставляет «Назад» и меняет подписи»;
   - «несколько сообщений — варианты у последнего; варианты не у последнего — бросок»;
   - «вариант не из вариантов по умолчанию, повтор варианта, пустая подпись, пустой список, больше 32 сообщений — бросок с id экрана; данных вида в тексте броска нет»;
   - «вид в отказе — текст отказа (у caught — текст представления), «Повторить», «В начало»; при непустом пути — и «Назад»; представление не вызывается»;
   - «шапка заместителя и «только чтение» — первым абзацем первого сообщения»;
   - «ключ истории: 'address' — от адреса, функция — от вида; без history — ключа нет»;
   - «возможности мессенджера доходят до представления: обрезка по capabilities.text даёт разный текст у editing и windowed».
3. `src/conversation/screen-fingerprint.test.ts` — перевести на `ViewMessage[]` (тот же вид — тот же отпечаток; другой текст, подпись, набор вариантов, цель, **число сообщений** — другой; заметка перед видом и ссылки не входят). `checks/package-manifest.chat-ui.test.ts` — `ChatViews` вместо `DialogViews`. `testing/example/example-preview.test.ts` не трогать (14 снимков — сверка рендерера).

**A2 — политики** (`Conversation` на `RuntimeKit` с локальными Def, как `conversation.test.ts:57-200`; `describe.each([editing, windowed])`, где сказано «на двух»; проверки — по `MemoryMessenger.chat` и журналу)

4. `src/conversation/conversation-show.test.ts` (новый):
   - «нажатие на живом экране, который последний, — правка на месте, и при переходе на другой экран тоже» (editing: `edited`, тот же handle; windowed: новое);
   - «после текста собеседника — новое сообщение, прежнее место — retire»;
   - «после заметки беседы — новое сообщение»; «сигналы enter, cancel — новое сообщение»;
   - «у мессенджера без правки всегда новое: журнал без edited» (windowed);
   - «вопрос поля и подтверждение — в живом месте: «Да» и «Нет» правят его на месте»;
   - «экран из нескольких сообщений: число совпало — правка каждого на месте; изменилось — новые, прежнее последнее — retire»;
   - «retire прежнего места — последнее сообщение со ссылками и chosen нажатого варианта; нажат вариант не этого сообщения — без chosen»;
   - «update не правит (edited: false) — остальные части новыми, прежнее последнее — retire»;
   - «проактивный показ: место последнее — правка на месте с initiative; не последнее — новое с initiative; windowed после окна — undelivered(window)»;
   - «положение переживает перезапуск: тот же мессенджер, новая беседа из снимка — нажатие правит прежнее сообщение на месте»;
   - **след в истории (критерий 2 spec), на двух:** «смена ключа — прежнее сообщение остаётся (retire с chosen), новое — show»; «тот же ключ — правка на месте; у мессенджера без правки — новое»; «уход с экрана со следом — прежнее остаётся, следующий экран новым, хотя место последнее»; «ключ по умолчанию — адрес экрана»; «тот же ключ, место не последнее — новое сообщение, прежнее — retire» (С4 = A); «в снимке — хэш ключа, а не значение»;
   - «перекрытие под мессенджер: два узла на одном наборе — с over своё представление, без — общее».
5. `src/conversation/conversation-outcomes.test.ts` (`git mv` из `dialog/dialog.test.ts`; на двух): по тесту на строку таблицы решения 5 — `moved`, `stayed`, `exited` (текст выхода перед видом home одним сообщением, путь сброшен), `confirm`, `rejected` (с черновиком и без), `refused` (с `caught`), `stale`, `unavailable` `disabled`/`readOnly`/`closed` (реакция: editing — текст ответа, сообщения нет; windowed — заметка), `unavailable: unknown` (бросок), локальные `changed`/`rejected`/`refused`/`unavailable`; «вид в отказе — «Повторить» открывает тот же адрес, «В начало» — вход home»; «неизвестная ссылка — editing: текст ответа «Такого варианта нет.», сообщения нет; windowed — заметка; ответ один». Сценарии 12 тестов `dialog.test.ts` — список «старый тест → где» в отчёте (свободный текст и выход — сторис и `conversation-steps`; выбор `Choice.value` — сторис; остальные — таблица).
6. `src/conversation/conversation-snapshot.test.ts` — строки «всё по схеме» с `latest`, `history`, `message`, записями `back`/`home`; мусор: `history` не hex или длиннее 64, `message` не по схеме, фрагментов 1025.

**A3 — путь** (локальный набор из **двух UI-модулей**: `roster` — список `{ page }` со состоянием `{ filter }` и действием перехода на профиль; `people` — профиль `{ personId }`; в учебном наборе модуль один — расхождение 1)

7. `src/conversation/conversation-path.test.ts` (новый):
   - **«Назад после перехода в экран другого UI-модуля — прежний экран с параметрами и состоянием»** (критерий 3 spec, на двух);
   - **«вход приложения сбрасывает путь — «Назад» нет»** (критерий 3);
   - «вариант «Назад» — когда путь не пуст, последним; нет — когда пуст»;
   - «представление скрыло «Назад» — варианта нет, сигнал back ведёт назад»;
   - «сигнал back — то же, что вариант; back при пустом пути — живой экран снова»;
   - «переход на тот же экран с другими параметрами путь не растит»; «переход на экран из пути — путь до него»;
   - «предел пути: сверх 16 давний забыт»;
   - «адрес элемента пути не восстановился — заметка «Прежний экран не восстановлен…», вход home, путь сброшен»;
   - «выход сторис и «В начало» сбрасывают путь»;
   - «Назад» старого экрана — «Экран уже закрыт.»; «back сбрасывает черновик»;
   - «путь переживает перезапуск» (`Conversations`, снимок с `path`).
8. `src/conversation/conversations.test.ts` — тест «в лог не идут данные собеседника» (`:687-740`) дополнить сценарием с путём (метка в состоянии экрана) и реакцией; `conversation-snapshot.test.ts` — `path` 17 элементов — мусор; записи `back` чужого вида — мусор.

**A4 — переезд сверки**

9. `testing/conversation-story.test.ts` (`git mv` из `dialog-story.test.ts`) — решение 6.1.
10. `acceptance/channels-story.test.ts` — решение 6.2.
11. `src/conversation/conversation-steps.test.ts` (`git mv` из `dialog/dialog-steps.test.ts`) — четыре сценария; `testing/messengers/messengers-boundary.test.ts`, `src/messenger/limited-messenger.test.ts` — удаление дублей DEBT-UI-17 (6.7).

## Было → станет

| Было | Станет |
|---|---|
| представление — текст тела строкой (`dialog-views.types.ts:10-12`), варианты добавляет `DialogReplies` | `ViewOutput`: сообщение или список, варианты-намерения; `ScreenPresenter.for` (строка) и `.of` (полная) |
| реестр `DialogViews` одного слоя | `ChatViews` с `over`: перекрытие пакета мессенджера |
| текст вида собирает `DialogReplies` (`dialog-replies.ts:49-93`) | `ScreenComposer`: варианты по умолчанию, вид в отказе, шапка, проверка вывода, ключ истории |
| каждый показ — новым сообщением (`conversation-screens.ts:177-190`, решение 8 Ф3) | живое место и положение: на месте или новым; `update`, `retire` |
| `handles` — все сообщения экрана, последние 32 (`conversation-screens.ts:189`) | сообщения живого места; `latest`, `history`, `message` в снимке |
| `retire` не вызывается | уход места — `retire(последнее, chosen)` |
| реакции на нажатие — заметкой, `answer` без текста (`conversation.ts:132-142`) | у мессенджера с ответом — текст `answer`, сообщения нет |
| следа в истории нет | ключ истории у представления, хэш в снимке |
| пути нет; сигналов 5 видов | `ConversationPath`, сигнал и запись `back`, запись `home`, путь в снимке |
| выход — заметка и новый показ входа (`conversation-outcomes.ts:134-137`) | вход home с текстом выхода перед видом, одним сообщением |
| вид в отказе — «Повторить» | «Повторить», «Назад» (путь не пуст), «В начало» |
| проактивный показ — всегда новым | на месте, если место последнее |
| сторис, приёмка, тесты политик — через фасад `Dialog` | сторис и политики — на беседе с двумя подставными мессенджерами; фасад — только уведомления и снимок |
| `dmg-ui/chat-ui`: `DialogViews` | `ChatViews` (значений по-прежнему 18) |

## Сохраняемое поведение

- **Снимки:** 14 — байт в байт, без `-u` и «obsolete»; `DialogRenderer` даёт ту же строку для одного сообщения (решение 1.6).
- **Фасад:** `DialogChannel`, `Dialog` (`start`, `say`, `press`, `suspend`, `resume`, `notify`, `replies`, `inbox`) — облик прежний; `dialog-delivery.test.ts` (4), `dialog-resume.test.ts` (4) — без правок; `dialog-graph-provider.test.ts` (3) — только имя реестра (`ChatViews.of` вместо `DialogViews.of`, `:57`).
- **Приёмка:** 4 теста, имена прежние, зелёная на каждом коммите шагов.
- **Беседа Ф3:** очередь, отсев повтора, таблица ссылок (эпоха, предел, вытеснение), перенос ссылок по отпечатку после перезапуска, черновик, раскладка «Ещё» и номера, пределы сигнала, личность, хранилище, лог без данных, один след на сигнал (D-UI-43), ровно один `answer` на нажатие последней операцией.
- **Тексты** заметок прежние: «Экран обновился.», «Экран уже закрыт.», «Действие сейчас недоступно.», «Выберите вариант.», «Такого варианта нет.», «Прежний экран не восстановлен — начнём сначала.», «Ввод отменён.», «Вложения здесь не принимаются.», «Такого входа нет.», «Ещё», «Сейчас не получилось. Попробуйте позже.»; подписи «Да», «Нет», «Повторить», «Пропустить», «Открыть». Новые: «Назад», «В начало».
- **Меняется намеренно** (тесты Ф3 правятся по 6.5): правка на месте у `editing`; реакции у `editing` — текстом ответа; выход — одно сообщение; проактивный показ — на месте.
- **Тесты, закрепляющие состав:** `checks/package-manifest.chat-ui.test.ts:9-28` (18 значений: `ChatViews` вместо `DialogViews`; вход `chat-ui/testing` — 4 без изменений), `checks/package-manifest.test.ts` (корень и `dmg-ui/server` — без изменений), `checks/package-manifest.testing.test.ts:92` (имена `ScreenPresenter`, `NotificationPresenter`, `DIALOG_CHANNEL` не во входе `dmg-ui/testing` — без изменений), `scripts/consumer-smoke.sh` (печатает число экспортов). Строки `checks/core-import-scanner.*.test.ts` с `DialogViews`/`DialogChannel` — фикстуры-тексты сканера, не импорты: не трогать. Перечислений ошибок и событий в составе нет.

## Внешние зависимости

- `dmg-core` (корень): `Trace`, `Result`/`ok`/`err`, `Identified`.
- `dmg-ui`: `ScreenRuntime` (`open`, `restore`), `ScreenInstance` (`snapshot`, `view`, `act`, `local`, `onChange`, `settled`), `InstanceView`, `InstanceJson`, `ScreenViewOf`, `ActionOutcome`, `LocalOutcome`, `AddressCodec`, `AddressJson`, `UiIds`, `AnyScreenDef`, `AnyNotificationDef`, `AnyUiSetDef`, `AnyUiAppDef`, `Refusal`.
- `dmg-ui/server`: `UiServer`, `RenderContexts`, `ServerContext`, `NotificationDelivery` (заглушка в тестах), `UiNotifier` (тесты).
- Внутри `chat-ui`: `MessengerPort` (`show`, `update`, `retire`, `answer` — без изменений), `LimitedMessenger`, `Message`, `TextBuilder`, `PlainText`, `TextTrimmer`/`TextSplitter` (представлениям), `OptionLayout`, `RefTable`, `ScreenFingerprint`.
- Глобальные `crypto.subtle` (хэш ключа), `TextEncoder`. `valibot` — схема снимка.
- В тестах: `MemoryMessenger` (`chat` — новый), `RuntimeKit`, `T0`, `oplogRecords`, `testRenderContext`, `ExampleApp`, `AwaitingBus`, `MemoryLogger`, `testUuid`, `useTempDir`.
- Новых зависимостей и направлений нет; ядро не правится.

## Решения пакета и документы

`docs/decisions.md`, раздел «Мессенджеры», после D-UI-49 (последний выданный). Записи ложатся в коммите, где код на них ссылается (`RuleCatalog`).

- **D-UI-50. Представление беседы — сообщения с вариантами-намерениями; реестр с перекрытием.** Представление экрана пишется один раз на общей части и возвращает одно сообщение или список (`ViewOutput`): текст типом и варианты-намерения без ссылок (`action`, `local`, `back`, `retry`, `home`); ссылки ставит беседа. Представление получает вид в типах экрана и набор показа `ViewKit`: возможности мессенджера (лимиты — решать ему) и варианты по умолчанию — доступные действия и локальные с подписями из Def, «Назад», если путь не пуст. Варианты — только у последнего сообщения и только из вариантов по умолчанию; подписи и порядок — представления; нарушение — дефект представления, бросок. Короткая форма `ScreenPresenter.for` — текст тела и варианты по умолчанию. Вид в отказе собирает беседа: текст отказа, «Повторить», «Назад», «В начало». Реестр `ChatViews` — на одно приложение мессенджера; `over` даёт новый реестр, где представления пакета мессенджера перекрывают общие по `id`; `presented()` — для рёбер `presents`. *Почему:* представление не знает таблицы ссылок, а скрыть и переставить «Назад» должно. *Отвергнуто:* представление возвращает только текст (нельзя скрыть «Назад»); сообщение со ссылками через обратный вызов (ссылки в представлении, отпечаток зависит от ссылок); ключ перекрытия — имя мессенджера в одном реестре (узел бесед и так одного приложения); параметр типа порта под поля мессенджера — до первого такого поля.
- **D-UI-51. На месте или новым — по положению живого места.** Живое место — сообщения последнего показа живого экрана или его шага (вид, вопрос поля, подтверждение, страница «Ещё»). Показ правит место на месте (`update`), если оно последнее в беседе, число и виды сообщений совпали и место не защищено следом в истории; иначе прежнее последнее сообщение места уходит (`retire` с прежними вариантами и ссылкой нажатого) и показ идёт новыми (`show`). Положение сбивают заметка беседы, любой сигнал собеседника, кроме нажатия, и уведомление; проактивный показ — в место, по инициативе. Мессенджер без правки на `update` шлёт новое — правило в беседе одно. Место (сообщения, последнее сообщение, хэш ключа, положение) хранится в снимке. *Почему:* одно правило для всех мессенджеров, от сторис не зависит. *Отвергнуто:* правка на месте всегда, пока экран живой (обновление уходит вверх, его не видно); вопрос и подтверждение — всегда новыми (лишние сообщения у мессенджера с правкой).
- **D-UI-52. След в истории по ключу.** Представление вправе объявить след (`history`): ключ — адрес экрана или значение из вида. Место с видом экрана со следом правит только вид того же экрана с тем же ключом — по положению; смена ключа, уход на другой экран или шаг — прежнее сообщение остаётся в виде «после ухода», показ идёт новым. Ключ в снимке — SHA-256: он может быть данными собеседника. Ядро о ключе не знает.
- **D-UI-53. Путь переходов и «Назад».** Беседа помнит путь — снимки экземпляров (адрес и состояние) экранов, с которых ушла переходом на другой экран; переход на тот же экран путь не растит, на экран из пути — обрезает до него; вход приложения, «В начало», выход сторис и невосстановленный экран путь сбрасывают; предел — 16. «Назад» (сигнал `back` или вариант) поднимает верхний элемент через `ScreenRuntime.restore`: тот же адрес и состояние, свежие данные; не восстановился — заметка и вход «в начало». Вариант «Назад» есть, когда путь не пуст; представление вправе скрыть или переставить его. Экран о пути не знает. Путь — необязательное поле снимка, состояние в нём — данные собеседника, только в снимке. *Почему:* снимок экземпляра ядра уже даёт адрес и состояние — ядро не правится. *Отвергнуто:* путь как история браузера (каждый переход — элемент: листание списка растит путь, циклы); помощник пути в ядре — сравнить не с чем до второго канала.
- **D-UI-54. Исходы беседы и ответ на нажатие.** Таблица исходов действия и локального действия (гайд «Пакет канала», §4) дополнена: где показ идёт в место, где заметкой, где реакцией. Выход сторис — вход «в начало» с текстом выхода перед видом одним показом. Реакции на нажатие, после которых экран не меняется («Такого варианта нет.», «Экран уже закрыт.», «Действие сейчас недоступно.»), у мессенджера с ответом на нажатие уходят текстом ответа, без сообщения, иначе — заметкой; на каждое нажатие — ровно один ответ. *Почему:* реакция не засоряет беседу и не сбивает положение.
- **D-UI-48 уточнить:** «Сторис, приёмка и тесты политик идут на беседе с двумя подставными мессенджерами; фасад держит доставку уведомлений и снимок экземпляра до уведомлений беседы».

`debt.md` («Последний выданный ID» → DEBT-UI-20):
- **DEBT-UI-16** переписать: «Место» — `dialog/dialog.ts`, `dialog/dialog-channel.ts`, `dialog/dialog-delivery.ts`, `dialog/reply-messenger.ts`; «Суть» — фасад нужен только уведомлениям (входящие реплики `DialogReply`, отсев `DialogDelivery`) и снимку экземпляра (`suspend`/`resume`); строку «Лишний тест» удалить (тесты переехали); «Погашает» — уведомления беседы `chat-ui`.
- **DEBT-UI-17** удалить (дубли удалены, 6.7).
- **DEBT-UI-20 (новый): помощник пути переходов не вынесен в ядро.** «Место» — `packages/chat-ui/src/conversation/conversation-path.ts`; «Суть» — путь переходов и «Назад» реализованы в общей части мессенджеров; у страничного канала «Назад» — история браузера, второй реализации нет, и общая форма в ядре не проверена; «Триггер» — канал `web-ui` с собственной навигацией по пути.

Остальные документы (шаг E):
- `docs/guides/channel-package.md` §4 — таблица исходов: колонки «сообщение» и «ответ», «В начало», реакции; §5 — представление (`ScreenPresenter.for/of`, `ViewKit`), реестр `ChatViews` и перекрытие, `presents` от `presented()`; §10 — пределы пути и места; §11 — сторис `conversation-story.test.ts`, `MemoryMessenger.chat`.
- `docs/guides/story-screen-notification.md:127` — ссылка на сторис.
- `README.md` (`:49-50`), `llms.txt` — состав `dmg-ui/chat-ui` (`ChatViews`, представления беседы), образец — беседа.
- `docs/reference/rules.md` не затронут: правил графа и проверок репо не прибавилось.

## Открытые вопросы

### Стратегические (форма публичного контракта и поведение для пользователя)

Статус (2026-11-17): **С1–С7 — вариант A, решения orchestrator.** Вопросы ушли в herald с ожиданием 3 минуты, ответа не было. С2–С6 приняты по таймауту (`q_rm7sk1tm5t`): каждое переигрывается одной веткой и тестами. С1 и С7 по таймауту не принимались (переиграть — правка формы и нескольких тестов) и ждали ответа; Нурболат в терминале поручил очевидные решения — много плюсов, меньше издержек — выбирать самому и вопросами не грузить (`q_1cf5s7ypgj`, `q_gml1nvidwf` закрыты решением агента).

- **С1 — A:** единственный вариант, при котором представление может скрыть и переставить «Назад» (ФР-6), а ссылки ставит беседа; прежние представления (`ScreenPresenter.for`) и их тесты не меняются.
- **С7 — A:** по плану фазы («сторис на двух подставных мессенджерах») и без копии сторис (TST-08). Издержка: до уведомлений беседы сторис проверяет уведомление на порту доставки (имя, получатель, ссылки), а текст во входящих — тест фасада `dialog-delivery.test.ts`.
- Все семь записаны в `summary.md` с тем, как переиграть.

Переиграть после фазы: «дёшево» — одна-две правки одного класса и тестов; «средне» — правка формы и нескольких тестов; «дорого» — формы, на которые опираются следующие фазы.

- **С1. Форма вывода представления.**
  - **A (рекомендую): `ViewMessage | ViewMessage[]` с вариантами-намерениями, `ViewKit` (возможности и варианты по умолчанию), `ScreenPresenter.for` прежний + `.of` полный.** Буквально по spec («сообщение или несколько», «Назад» скрыть или переставить); прежние представления и тесты не меняются; отпечаток не зависит от ссылок.
  - **B: представление возвращает только текст (или список текстов), варианты добавляет беседа.** Проще, но «скрыть или переставить» и переподписать нельзя — требование ФР-6 не выполняется.
  - **C: представление строит `Message` со ссылками через обратный вызов набора (`kit.ref(intent)`).** Один тип сообщения, но ссылки и таблица попадают в представление; отпечаток и проверка вывода сложнее.
  - Переиграть: средне до Ф8 (потребители — пример и тесты), дорого после Ф10.
- **С2. Перекрытие мессенджера и `MessengerPort<M>`.**
  - **A (рекомендую): слой реестра `ChatViews.over(...)` на приложение, общие типы; параметр типа порта не вводить до первого поля мессенджера (Ф10).** Мало кода, механизм проверен тестом; параметр типа со значением по умолчанию добавится без слома.
  - **B: один реестр на все приложения с ключом по имени мессенджера (`capabilities.name`).** Узел бесед и так одного приложения; имя мессенджера становится ключом контракта.
  - **C: `MessengerPort<M>` и `ChatViews<M>` сейчас.** Типы мессенджера в перекрытии с первого дня; генерик протягивается через `Conversations`, беседу и тесты без потребителя.
  - Переиграть: дёшево (B и C аддитивны).
- **С3. Что считается «положением» и что правится на месте.**
  - **A (рекомендую): живое место — вид, вопрос поля, подтверждение, «Ещё»; положение сбивают заметки и любой сигнал, кроме нажатия; проактивный показ — на месте.** У мессенджера с правкой сценарий «нажал — экран сменился» идёт в одном сообщении; на мессенджере без правки ничего не меняется.
  - **B: на месте только вид экрана; вопрос, подтверждение — всегда новыми.** Ближе к Ф3, но на каждый шаг входа — новое сообщение.
  - **C: как A, но проактивный показ — всегда новым** (как Ф3). Собеседник видит обновление внизу, но копятся копии экрана.
  - Переиграть: дёшево (одна ветка `ConversationOutput`), но меняет ожидания тестов показа.
- **С4. След в истории: тот же ключ, но место не последнее** (п. 8 и п. 9 roadmap расходятся: «после текста — новое» и «тот же ключ — на месте»).
  - **A (рекомендую): положение главнее — новое сообщение, прежнее уходит (`retire`).** Одно правило; цена — после ответа текстом шаг повторится ниже.
  - **B: правка прежнего сообщения ключа на месте, даже если оно не последнее.** Шаг не дублируется, но правка уходит вверх беседы и её не видно; беседе нужно помнить сообщения ключа отдельно от места.
  - Переиграть: дёшево (аддитивное поле в снимке и ветка) — решать на вехе школы по сценарию шага урока.
- **С5. Реакции на нажатие — текстом ответа.**
  - **A (рекомендую): «Такого варианта нет.», «Экран уже закрыт.», «Действие сейчас недоступно.» у мессенджера с `pressAnswer` — текстом `answer`, без сообщения; иначе — заметкой.** Беседа не засоряется, положение не сбивается.
  - **B: как Ф3 — заметка всегда, ответ без текста.** Проще, но каждое старое нажатие — сообщение и потеря правки на месте.
  - **C: и заметка, и текст ответа.** Дублирование.
  - Переиграть: дёшево.
- **С6. Правила пути.**
  - **A (рекомендую): переход на тот же экран путь не растит; на экран из пути — обрезка до него; ссылка `open` — как переход; предел 16; элемент не восстановился — заметка и вход «в начало».** Путь короткий, циклов нет, «Назад» — «наверх».
  - **B: как история браузера — каждый переход элемент пути.** Листание списка растит путь, «Назад» листает страницы назад и дублирует «Назад» списка; карточка → «К списку» → «Назад» вернёт в карточку.
  - Переиграть: дёшево (правило в `ConversationPath.leave`).
- **С7. Судьба фасада и сверочных тестов в этой фазе.**
  - **A (рекомендую): сторис (`git mv`, два мессенджера, уведомления — на порту доставки), приёмка, тесты политик и шагов переезжают на беседу сейчас; фасад остаётся только для уведомлений и снимка (`dialog-delivery`, `dialog-resume`) до уведомлений беседы.** Критерий 1 spec закрывается без дублей (TST-08); тексты уведомлений в сторис возвращает следующая фаза.
  - **B: фасад и все его тесты не трогать; сторис на двух мессенджерах — новым тестом рядом.** Меньше объём сейчас, но две сторис одного сценария и 16 тестов политик через `ReplyMessenger` до следующей фазы (модель Sonnet) переезжают там.
  - **C: удалить фасад сейчас** — уведомления беседы пришлось бы делать в этой фазе.
  - Переиграть: средне (переезд тестов обратно не нужен; при B переезд просто сдвигается).

### Тактические — приняты по рекомендации (orchestrator, 2026-11-17)

- **Т1.** Пределы: путь — 16 элементов; сообщений одного показа — 32 (`MAX_HANDLES`, теперь «на место»); фрагментов сообщения в снимке — 1024, ссылка фрагмента — 2048.
- **Т2.** Ключ истории — SHA-256 hex в снимке; сравнение — по хэшу.
- **Т3.** Последнее сообщение места хранится в снимке (`message`): без него после каждого перезапуска (выкатки) варианты прежнего места не уходят у мессенджера с правкой. Цена — снимок крупнее на одно сообщение.
- **Т4.** Версия снимка — `1`, новые поля необязательные; снимок без них — «не последнее», первый показ новым.
- **Т5.** Проверка вывода представления — бросок (дефект кода проекта); у узла — `error` без данных, как другие дефекты беседы.
- **Т6.** Выход сторис — текст выхода заметкой перед видом входа «в начало», одним показом (меньше сообщений; тест фасада «выход — отдельной репликой» уходит с переездом `dialog.test.ts`).
- **Т7.** Порядок ухода: `retire` прежнего, потом `show`; `edited: false` у `update` — остальное новыми, прежнее последнее — `retire`.
- **Т8.** «Назад» при пустом пути — живой экран снова, без заметки; элемент пути не восстановился — заметка «Прежний экран не восстановлен…» и вход «в начало» (без попытки следующего элемента).
- **Т9.** Подписи «Назад», «В начало»; `VIEW_TEXTS` для подписей и шапки, `CONVERSATION_TEXTS` — для заметок; `DIALOG_TEXTS` удаляется.
- **Т10.** Имена: `ChatViews`, `ViewKit`, `ViewMessage`, `ViewOption`, `ViewOutput`, `ScreenComposer`, `ConversationOutput`, `ConversationPath`; `ScreenPresenter`, `NotificationPresenter`, `DialogRenderer`, `exampleDialogViews`, `DIALOG_CHANNEL` сохраняются (снимки и составы входов прежние); переименование `Dialog*` — вместе с поставщиком на несколько приложений (Ф6) или при сводке (Ф12).
- **Т11.** `NotificationPresenter` — без изменений (строка): форма показа уведомления — фаза уведомлений.
- **Т12.** DEBT-UI-17 гасится здесь (триггер сработал); DEBT-UI-20 пишется здесь (решение возникло здесь), Ф12 его только сверяет.
- **Т13.** `MemoryMessenger.chat(peer)` — помощник теста; новые значения во вход `chat-ui/testing` не идут.
- **Т14.** `DialogRenderer(views, capabilities?)` — возможности по умолчанию просторные; сообщения через `\n\n`.
- **Т15.** `back` сбрасывает черновик; `back` — не нажатие, ответа нет.
- **Т16.** Запись `open` (повтор, ссылка уведомления) — как переход для пути; «Повторить» того же экрана путь не меняет.
- **Т17.** Аудит безопасности добавлен в план фазы задачей перед ревью (решение orchestrator): `dmg-security-auditor` на `conversation-output.ts`, `conversation-path.ts`, схему снимка — в снимок приходят новые данные собеседника (состояние экранов пути, последнее сообщение места, хэш ключа).
- **Т18.** Заметка узла «Сейчас не получилось…» (`conversations.ts`, `later`) положение беседы не сбивает (беседы нет, снимок не пишется) — следующая правка может уйти на сообщение выше заметки; косметика.
- **Т19.** Своего «вида после ухода» у представления нет: `retire` несёт последнее сообщение и `chosen`, вид решает мессенджер; поле `leave` в `ScreenPresenterSpec` добавится без слома, если понадобится.

## Правила (ID)

- ARC-08 — только публичные входы, относительные пути внутри пакета; ARC-09 — без `process.env`.
- ERR-01 — внешний ввод (сигнал `back`, снимок с путём и местом) не бросает; ERR-06 — `never` в разборе исходов, сигналов (`back`), записей (`back`, `home`), вариантов (`ViewOption.kind`); ERR-07 — `warn`/`error` без данных собеседника: состояние пути, текст сообщения места, ключ истории, текст реакции не в логе.
- CODE-02 — TS `private`; CODE-04 — `D-UI-N` одна, в шапке юнита; JSDoc до 6 строк, длиннее — `@see` на тест.
- D-UI-27 — одно приведение `view as ScreenViewOf<D>` в представлении.
- TST-04 — без таймеров (сторис — `settled()`, не `Bun.sleep`); TST-08 — тесты переезжают (`git mv`), дубли DEBT-UI-16 и DEBT-UI-17 удаляются, сценарии, проверенные таблицей исходов, не повторяются в `conversation-show`.
- Проверки репо: `ChannelWordScanner.chatUi`, `TrackReferenceScanner`, `CoreImportScanner` (зона `chat-ui/src` для `view/`), `PackageDirections`, `RuleCatalog`, `DocsLinkChecker` (ссылки на сторис).

## Расхождения spec и плана с кодом

1. **Критерий 3 spec** («после перехода в экран другого UI-модуля»): в учебном наборе один UI-модуль (`packages/core/testing/example/example-ui.set.ts:11`, `todo.ui-module.ts`), переход карточка ↔ список — внутри модуля. Тест критерия — на локальном наборе из двух модулей в тесте беседы; учебный пример не правится.
2. **«Назад» списка и «Назад» канала:** у `TaskListScreenDef` действие `prev` подписано «Назад» (`packages/core/testing/example/todo/task-list.screen.ts:79-82`; сторис жмёт его — `dialog-story.test.ts:171-173`). На списке путь в учебном примере всегда пуст (вход, выход и «К списку» его сбрасывают — правило 4.2), поэтому подписи не сталкиваются; в общем случае представление вправе переподписать «Назад» (С1). Помощник сторис ищет вариант по подписи в последнем сообщении места.
3. **Сторис на двух мессенджерах (план, критерий 1) и уведомления:** сторис (`dialog-story.test.ts:204-222`) проверяет входящие B, а уведомлений у беседы ещё нет — в этой фазе уведомления проверяются на порту доставки (решение 6.1); f3 решение 8 относило переезд сторис и приёмки к фазе уведомлений — план Ф4 («сторис проходит на обоих подставных мессенджерах») его опережает, брифом принят переезд сейчас (С7).
4. **ФР-4 / f2 1.7** («представление возвращает `Message | Message[]`»): `Message` несёт ссылки (`message.types.ts:28-29`), их ставит беседа — нужен свой тип вывода `ViewMessage` (С1).
5. **Roadmap §2 п. 8 и п. 9** расходятся при «тот же ключ, место не последнее» (С4); п. 8 не говорит, какие сигналы «текст человека»: команды и «отмена» у мессенджеров — сообщения, у части мессенджеров и нажатие приходит сообщением (`dmg-ui-chat.md` §3, «нажатие»). Принято: положение сбивает любой сигнал, кроме `press` (2.1).
6. **Сторис ждёт опросом** `Bun.sleep` (`dialog-story.test.ts:93-107`) — против TST-04; при переезде — `settled()`.
7. **DEBT-UI-17:** его триггер срабатывает в этой фазе (`debt.md:89-92`), в плане фазы его нет — гасится шагом A4 (Т12).
8. **ФР-17 / план Ф12** («помощник пути — запись в долг пакета» в фазе документов): решение возникает здесь — запись DEBT-UI-20 здесь (правило трека «решения и документы пишутся в фазе, где возникли»).
9. **Риск брифа Ф3** «`ConversationReplies` заменяется реестром»: по сути реестр заменяет `DialogViews`/`DialogReplies`, а `ConversationReplies` остаётся — намерения → ссылки и раскладка (1.6).
10. **`handles` в снимке** меняют смысл: было — все сообщения экрана (последние 32, `conversation-screens.ts:189`), станет — сообщения живого места (2.7); старые снимки читаются безопасно (Т4).
11. **Страничный канал** «Назад» не делает (`packages/core/testing/page/**` — навигации по пути нет, её даёт браузер): образца нет, перенимать нечего.

## Риски для следующих фаз (что может потребовать менять форму)

- **Уведомления:** `knock()` после доставки; ссылка уведомления (`open`) растит путь по правилу 4.2 — если «Назад» после уведомления окажется лишним, ссылки уведомления сбрасывают путь (одна строка); `NotificationPresenter` получит форму вывода сообщения — `ChatViews` уже хранит уведомления в слоях; удаление фасада: `Dialog.resume` — образец переноса сессий вехи школы (`Conversation.resume` — сброс пути).
- **Граф:** рёбра `presents` — от `ChatViews.presented()` реестра каждого приложения; правило лимитов — `ScreenComposer.compose(view, false)` с возможностями приложения, затем `MessageFit` по каждому сообщению; представления, режущие текст сами, дадут разный рендер у разных мессенджеров — правило меряет рендер своего приложения. `ExampleRenderer` ядра отдаёт строку (`packages/core/testing/preview/example-preview.types.ts:10-13`) — правилу нужен рендер сообщениями, не строкой.
- **Telegram (Ф8):** `retire` после перезапуска получает `message` из снимка; редактирование старше 48 ч — `edited: false` и новое; ответ на нажатие ≤ 200 — страж режет; команды — сигналы `enter`/`cancel`/`back`, сбивающие положение.
- **Перекрытие под Telegram (Ф10):** поля мессенджера поверх `ViewMessage`/`ViewOption` (отключённая кнопка у ушедшего места — `retire` с `message`) — выбор между `MessengerPort<M>` и переносом полей как есть (1.8).
- **Веха школы:** шаги урока — след в истории (`history: (view) => stepId`); сценарий «ответ текстом на шаге» даёт повтор шага ниже (С4); при большом пути со сложным состоянием экранов снимок растёт (16 × состояние экрана).

## Критерии приёмки

1. `bun run check` зелёный. Тестов больше 1384, файлов не меньше 113, снимков ровно 14 — без `-u` и «obsolete»; `git diff a928174 -- packages/chat-ui/testing/example/__snapshots__` пуст.
2. Именованные тесты критерия 2 spec («смена ключа — прежнее остаётся, новое — show», «тот же ключ — на месте», «у мессенджера без правки — всегда новое») на двух мессенджерах.
3. Именованные тесты критерия 3 spec («Назад после перехода в экран другого UI-модуля — прежний экран с параметрами и состоянием», «вход приложения сбрасывает путь») на двух мессенджерах.
4. Тест на каждый исход `ActionOutcome` (8 видов, у `unavailable` — каждая причина) и `LocalOutcome` (4 вида) — на двух мессенджерах; вид в отказе — «Повторить» и «В начало».
5. `testing/conversation-story.test.ts` зелёный на `editing` и `windowed` одним `exampleDialogViews` и `exampleCodes()`; `acceptance/channels-story.test.ts` зелёный на беседе; в сторис нет `Bun.sleep`.
6. Переезды: `dialog-story.test.ts` → `conversation-story.test.ts`, `dialog/dialog.test.ts` → `conversation/conversation-outcomes.test.ts`, `dialog/dialog-steps.test.ts` → `conversation/conversation-steps.test.ts` (`git mv` в коммите; список «старый тест → где» в отчётах A2 и A4); `git diff a928174 -- packages/chat-ui/src/dialog/dialog-delivery.test.ts packages/chat-ui/src/dialog/dialog-resume.test.ts packages/core packages/tg-bot package.json` пуст.
7. Тест перекрытия: узел с `exampleDialogViews.over([...])` показывает представление мессенджера, узел с общим реестром — общее.
8. Тест «в лог не идут данные собеседника» покрывает путь (метка в состоянии экрана), сообщение места и реакцию.
9. `grep -rnE "from '(node:|bun:|dmg-core/app)" packages/chat-ui/src --include=*.ts | grep -v test.ts` пуст; сканеры слов, `track-references`, `docs-links` зелёные; `dialog-views.ts`, `dialog-replies.ts` удалены, `DialogReplies` и `DIALOG_TEXTS` в коде не встречаются.
10. В `docs/decisions.md` — D-UI-50…54, D-UI-48 уточнён; в `debt.md` нет DEBT-UI-17, DEBT-UI-16 сужен, есть DEBT-UI-20, «Последний выданный ID: DEBT-UI-20».
11. Составы: `dmg-ui/chat-ui` — 18 значений (`ChatViews` вместо `DialogViews`), `dmg-ui/chat-ui/testing` — 4; `smoke: ok` на коммитах шагов B и E (или «не запущено: причина»).

## Отчёты

(дополняются по шагам)

### Шаг A1 — red-тесты представлений (`dmg-test-designer`, Opus, 2026-11-17)

Проверено orchestrator: `bun test` репо — 1373 pass, 15 fail (12 тестов отпечатка — новая форма входа; состав `dmg-ui/chat-ui`; два файла `view/` — нет модуля `./chat-views`), 115 файлов, 14 снимков зелёные; `bun run lint` зелёный (388 файлов); прод-код не изменён. Тесты: `view/chat-views.test.ts` 5, `view/screen-composer.test.ts` 18 (сценарий бросков — `test.each` из 9 случаев), `conversation/screen-fingerprint.test.ts` 10 → 12 (переведён на `ViewMessage[]`), состав входа — `ChatViews` вместо `DialogViews`. Тест-дизайнер проверил тесты на черновой реализации (35 из 35) и удалил её. Тесты лежат незакоммиченными до шага B.

Сцена `ScreenComposer`: локальный экран в своём наборе на учебном приложении (действия `save`, `leave`, недоступное `archive`; локальные `tick`, недоступное `fold`); вид — литерал `InstanceView` (готовый и в отказе), контекст — `testRenderContext` с признаками заместителя и «только чтение»; возможности — наборы `editing` и `windowed`.

Толкования — контракт автора, закреплён тестами:

1. Вариант по умолчанию — ровно `{ kind, name, label }`: доступные действия, затем доступные локальные, в порядке вида; «Назад» — `{ kind: 'back', label: 'Назад' }` последним. `kit.options` — тот же список вместе с «Назад».
2. `kit.message('строка')` — `TextBuilder.of(строка)` и варианты по умолчанию; `kit.message(t, [])` — без вариантов.
3. Вид в отказе — одно сообщение, варианты по порядку: «Повторить», «Назад» (если `back`), «В начало»; свой текст — только при `refusal.caught === true` и тексте по коду, иначе `refusal.text`; представление не вызывается, ключа истории нет, шапка есть.
4. Шапка — `(Вы работаете за другого человека)`, `(только чтение)` или обе через запятую; текст первого сообщения — как собрал бы `TextBuilder`: шапка, абзац, фрагменты тела (соседние без стилей склеиваются); остальные сообщения без шапки.
5. Проверка вывода: вариант сверяется с вариантами по умолчанию по паре «вид и имя»; повтор — та же пара при любой подписи (у «Назад» — по виду); пустая подпись — `''`; 0 и 33 сообщения — бросок, 32 — можно, все сообщения без вариантов — можно; текст броска содержит id экрана и не содержит данных вида и параметров адреса.
6. Ключ истории: `'address'` — ровно `JSON.stringify(view.address)`; функция — её значение; без `history` — `undefined`.
7. `kit.capabilities` равны возможностям из конструктора `ScreenComposer`.
8. `ChatViews`: порядок `presented()` не закреплён, повторов нет; `over` с Def, которого нет в общем слое, добавляет его; `over` возвращает новый объект с тем же `set`, неудачный `over` прежний реестр не меняет; текст броска содержит id (для Def вне набора — имя Def).
9. Отпечаток — `ScreenFingerprint.of(messages: readonly ViewMessage[])` (массив сообщений, не `ComposedScreen`); граница сообщений входит; лишние поля и ключ истории — нет.

### Шаг B — представления (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `df3cbfd`

Гейт orchestrator: `bun run check` зелёный два прогона подряд — biome 392 файла, `tsc` чистый, 1409 pass, 0 fail, 115 файлов, 14 снимков (без `-u`, «obsolete» нет); `smoke: ok` (`dmg-ui/chat-ui` — 18 экспортов). Red-тесты шага A1 (35) зелёные и не менялись. Снимки, `packages/core`, `tg-bot`, `package.json`, `message/`, `limit/`, `messenger/`, `acceptance/`, `debt.md`, тесты `dialog-delivery`, `dialog-resume`, сторис — без изменений. В существующих тестах — только имена и импорты (`ChatViews.of`, поле спеки `views`): `conversation.test.ts`, `conversation-input.test.ts`, `dialog-steps.test.ts`, `dialog-graph-provider.test.ts`. В `docs/decisions.md` — D-UI-50.

Переезды (`git mv`): `dialog/dialog-views.ts` → `view/screen-presenter.ts`, `dialog/dialog-views.types.ts` → `view/view.types.ts`, `dialog/dialog-replies.ts` → `view/screen-composer.ts`.

Сверх брифа или иначе (принято):

1. Запись ссылки `home` заведена в этом шаге (вид записи, схема снимка, ветка нажатия — вход home): «В начало» у вида в отказе.
2. `ConversationReplies.screen(composed, view, serial, lead?, page)` — параметр `lead` оставлен: заметка перед видом идёт первым абзацем первого сообщения; абзац собирает `ScreenComposer.lead` (им же ставится шапка).
3. Текст отказа исхода `refused` даёт `ScreenComposer.refusal`; сборщик передаётся в `ConversationOutcomes`.
4. `ScreenPresenter.caught` берёт текст через `Object.hasOwn` (код отказа приходит от сервера).
5. `MAX_HANDLES = MAX_VIEW_MESSAGES` (32 — один источник); подпись «Ещё» — в `VIEW_TEXTS`.
6. Ветка `back` в `ConversationReplies.target` бросает дефект: путь ещё не ведётся.
7. `dialog/index.ts` представления больше не реэкспортирует; `REPLY_CAPABILITIES` экспортируется из `reply-messenger.ts` (просторные возможности рендерера по умолчанию).

Что знать шагу C (политики показа):

- Отправка пока целиком в `ConversationScreens`: `show()` (цикл по сообщениям, `handles` до 32), `send()`, `note()`; шаги отправляют `ConversationInput.ask` и `ConversationOutcomes.settle` через `screens.send`.
- Сборщик строит `Conversation` (`new ScreenComposer(spec.views, spec.messenger.capabilities)`) и кладёт в части `ConversationScreens` и `ConversationOutcomes`.
- `back` подставляется в два вызова `compose(view, false)` в `conversation-screens.ts` — в `show` и в пробуждении (отпечаток после перезапуска); там же убрать бросок ветки `back`.
- Ключ истории — в `composed.history` открытым значением; хэшировать и хранить — шаг C.
- `Message` из `ViewMessage` строит один приватный метод `ConversationReplies.message(text, options)`.

### Шаг A2 — red-тесты политик показа (`dmg-test-designer`, Opus, 2026-11-17)

Проверено orchestrator: `bun test` репо — 1396 pass, 89 fail, 1485 тестов, 116 файлов, 14 снимков зелёные; красные только в тестах шага (помощник `chat` — 5, положение и след — 29, таблица исходов — 34, схема снимка — 14, правленые ожидания прежних тестов — 7); `bun run lint` зелёный (393 файла); прод-код и `memory-messenger.ts` не изменены. Новых тестов 88: `memory-messenger.test.ts` +5 (`chat`), `conversation-show.test.ts` 30, `conversation-outcomes.test.ts` 36 (18 строк таблицы на двух мессенджерах; переезд `git mv` из `dialog/dialog.test.ts`), `conversation-snapshot.test.ts` +17 строк. Тест-дизайнер проверил тесты на черновой реализации (1485 из 1485, шесть мутаций ловятся) и удалил её. Тесты лежат незакоммиченными до шага C.

Сцены: `conversation-show` — локальный набор (главный, другой, форма, экран из нескольких сообщений, шаг со следом по ключу из данных, страница со следом по адресу), мессенджер-шпион с признаком инициативы и мессенджер, у которого `update` всегда даёт `edited: false`; `conversation-outcomes` — набор из семи экранов, исполнитель-наследник `ScreenRuntime` (закрывает экземпляр мимо беседы ради `closed`), ссылки для `readOnly` и `unknown` внедряются в снимок.

Список «старый тест `dialog.test.ts` → где проверяется»:

| № | Старый тест | Где проверяется |
|---|---|---|
| 1 | свободный текст основному действию | `conversation-show` «после текста собеседника…», сторис |
| 2 | `exited` | таблица исходов, `exited` |
| 3 | нет основного действия — «Выберите вариант» | `dialog-steps.test.ts` (переедет в `conversation-steps`) |
| 4 | `Choice.value` | `conversation-show` «вопрос поля и подтверждение…», сторис |
| 5 | `rejected`, повтор поля | таблица, «rejected с черновиком» |
| 6 | `moved`; старая ссылка — «Экран уже закрыт» | таблица, `moved`; `conversation.test.ts` «ссылка закрытого экрана» |
| 7 | `confirm` | таблица, `confirm` |
| 8 | недоступное по данным | таблица, «unavailable: disabled» |
| 9 | `stale` | таблица, `stale` |
| 10 | «Повторить» при отказе загрузки | таблица, «вид в отказе» |
| 11 | перечитывание по событию | `conversation-show` «проактивный показ…»; `conversation.test.ts` (после окна) |
| 12 | `stayed` и локальное без дубля | таблица, `stayed` и «локальное changed» |

Правки ожиданий прежних тестов (решение 6.5) — только временное поведение прошлой фазы; помощники «ссылка варианта» и «последний показ» теперь видят и правки (`edited`):

- `conversation.test.ts`: «неизвестная ссылка» и «ссылка закрытого экрана» — заметка → `answered` с текстом; «строго по одному» — журнал `sent, edited, answered, answered с текстом`; «после окна» у `windowed` — `via` и `operation` `'update'` вместо `'show'`; в четырёх тестах последний показ ищется с учётом правок.
- `conversation-input.test.ts`: «отмена посреди шагов» — «Действие сейчас недоступно.» текстом ответа.
- `conversations.test.ts`: «id длиннее 256» — `answered, retired, sent`; «предел бесед» и два теста перезапуска — счёт показов с правками; «в лог не идут данные» — недоставка попадает в `retire`.

Толкования — контракт автора, закреплён тестами:

1. Показ новыми: сначала `retire` прежнего последнего сообщения места (только если у него есть варианты), затем `show` каждой части, `answer` — последним.
2. `edited: false` на части i: `update(i)` → `retire` прежнего последнего → `show` остальных; место — новые handles.
3. `retire` несёт последнее содержимое места после правок, со ссылками; `chosen` — только если ссылка нажатия среди вариантов этого сообщения.
4. Реакция: у `editing` — одна запись `answered` с текстом, без сообщения; у `windowed` — заметка и `answer` без текста.
5. Недоставка `update` и `retire` — `warn` с `operation: 'update'` / `'retire'`; проактивный показ на месте — `update` с `{ initiative: true }`.
6. `ChatLine` — строка на каждый `sent`; `message` — последнее содержимое; `edits` — число правок; `retired`/`chosen` — из записи ухода; `answered` и `undelivered` строк не дают. Тип — во входе `chat-ui/testing`.
7. Снимок: `latest: true`; `history` — SHA-256 hex строки ключа (для `'address'` — от `JSON.stringify(view.address)`); `message` — `TextMessage` с пределами решения 2.7. «Тот же экран» — тот же номер живого экрана.
8. Тексты: выход — «подпись\n\nописание\n\n<вид входа>» одним сообщением; отказ — «текст\n\n<вид>». При `moved`, `exited`, «В начало», «Повторить» место переходит к новому экрану — правка на месте.

Находки тест-дизайнера: два теста `conversation.test.ts` («неизвестная ссылка…», «устаревшая ссылка действия…») теперь повторяют строки таблицы исходов — удалить автору шага C (TST-08); ветку `moved` с недекодируемым адресом из ядра не получить — тестом не покрыта; при «перезапуске» на новом `MemoryMessenger` handles снова идут с `m1` (подвох сцены, не дефект). Фасад, сторис и приёмка по чтению кода и на черновике не ломаются (`ReplyMessenger` без правки).

### Шаг C — политики показа (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `3333b03`

Гейт orchestrator: `bun run check` зелёный два прогона подряд — biome 395 файлов, `tsc` чистый, 1485 pass, 0 fail, 116 файлов, 14 снимков; `smoke: ok` (`dmg-ui/chat-ui` — 18, `chat-ui/testing` — 4). Red-тесты шага A2 зелёные и не менялись. Снимки, `packages/core`, `tg-bot`, `package.json`, `message/`, `limit/`, `messenger/`, `view/`, `acceptance/`, сторис, тесты фасада (`dialog-steps`, `dialog-delivery`, `dialog-resume`, `dialog-graph-provider`), `debt.md`, README, `llms.txt`, гайды — без изменений. `ReplyMessenger` не правился: у реплик нет правки, `update` даёт новую реплику; выход у фасада теперь одна реплика. В `docs/decisions.md` — D-UI-51, D-UI-52, D-UI-54.

Дубли в `conversation.test.ts` **не удалены** — в обоих есть проверки, которых нет в таблице исходов: «неизвестная ссылка…» — ядро не вызвано (`acted === 0`); «устаревшая ссылка действия…» — в новом виде нет старой ссылки, ссылки выданы заново. Принято.

Отличия от формы решения 2.1 (приняты):

1. `ConversationOutput(parts, screen?: LiveScreenJson)` — номер экрана снимка нужен как владелец следа.
2. `view(screen, messages, key, send?)` — номер экрана для «того же живого экрана»; ключ передаётся открытым, хэширует место.
3. `end(done)`: положение сбивается не в начале сигнала, а с первым показом сигнала или в `end(true)` — сигнал с дефектом место не трогает (иначе снимок менялся бы при броске порта мест).
4. Заметка сбивает положение, только если доставлена.
5. При сравнении «число и вид сообщений» сравнивается число: у `Message` пока один вид.
6. `Sha256` — отдельный класс (`sha256.ts`): хэш отпечатка и ключа считается одним кодом.

Что знать шагу D (путь и «Назад»):

- `back` у сборщика — два вызова `compose(view, false)` в `conversation-screens.ts` (`show()` и пробуждение); ветка `back` в `ConversationReplies.target` всё ещё бросает.
- Место от экрана не зависит: `ConversationScreens.replace()` даёт новый номер, место остаётся; у следа владелец — прежний номер, поэтому после ухода с экрана со следом показ идёт новым. Для «Назад» на месте достаточно `show()` после `restore` и `replace`.
- Сигнал `back` — в `ConversationSignal` и разборе `Conversation.handle`; положение он сбивает сам (любой вид, кроме `press`); ответа нет.
- Запись `back` — в `RefEntry`/`RefTarget`, схеме и разборе `Conversation.press`; чужой экран — `output.react` с «Экран уже закрыт.».
- Точки пути: уход — исход `moved` (`ConversationOutcomes.settle` → `screens.openJson`) и запись `open`; сброс — `enter`, `home` (запись и выход), невосстановленный экран (пробуждение, `openJson`), `resume`.
- Снимок — `Conversation.snapshot()`, схема — `conversation-snapshot.ts`, пишет узел.

### Шаг A3 — red-тесты пути и «Назад» (`dmg-test-designer`, Opus, 2026-11-17)

Прогон orchestrator на `3333b03`: 1489 pass, 25 fail (1514 тестов, 117 файлов), 14 снимков зелёные; `biome` зелёный (396 файлов); `tsc` красный только в двух тестовых файлах (сигнал `back`, запись `back`, поле `path`); прод-код не тронут (`git diff --stat -- ':!*.test.ts'` пуст). Красные — только новые: 19 тестов `conversation-path.test.ts`, 5 строк `conversation-snapshot.test.ts`, тест лога в `conversations.test.ts`.

Файлы: `conversation/conversation-path.test.ts` (новый, 19 тестов; два теста критерия 3 — на `editing` и `windowed`), дополнены `conversations.test.ts` (в тесте лога — сценарий с состоянием экрана в пути и реакцией «Экран уже закрыт.») и `conversation-snapshot.test.ts` (+10 проверок: путь из 16 и запись `back` по схеме; путь из 17, путь не массив, запись `back` неверной формы — мусор). Сверх брифа три теста: «Повторить» вида в отказе путь не меняет; после «Назад» у экрана новый номер; `back` при пустом пути сбрасывает черновик.

Сцена — набор `pathUi` из двух UI-модулей: `roster/list` (параметр `{ page }`, состояние `{ filter }`, «Профиль», «Дальше», локальное «Пометить»), `people/profile` (параметр `{ personId }`, «Заметки», «Другой», «К списку», отказ по `world.broken`), `people/notes` (представление прячет «Назад»; «К профилю», «Добавить», «Готово»), `people/hop0..17` — цепочка для предела пути.

Толкования, закреплённые тестами (контракт шага D, приняты):

1. «Прежний экран с параметрами и состоянием» — после «Назад» `address` и `state` живого экрана равны тем, что были перед уходом; данные загружаются заново; ревизия не закреплена. Элемент пути в снимке — `{ address, state, revision }`.
2. После «Назад» у экрана новый номер: ссылки прежнего показа — «Экран уже закрыт.». `back` при пустом пути — тот же экземпляр.
3. Журнал: вариант «Назад» — показ в место (`editing` — `edit`, затем `answer`; `windowed` — `update`); сигнал `back` — `retire` прежнего места (если были варианты), затем `show`, ответа нет; при пустом пути так же и без заметки. Элемент не восстановился — заметка отдельным сообщением, затем вид home отдельным; нижние элементы пути не пробуются, состояние home начальное.
4. Снимок: пустой путь — поля `path` нет (не `[]`); непустой — старые первыми, ≤ 16. Запись — `{ ref, kind: 'back', screen: <номер живого>, label: 'Назад' }`.
5. `back` при живом черновике сбрасывает его без заметки «Ввод отменён.»; следующий текст черновику не идёт.
6. Переход на экран из пути снимает его и всё выше, цель открывается с начальным состоянием; «Повторить» путь не меняет; сверх 16 забывается давний.
7. «Назад» — последним: `[Заметки, Другой, К списку, Назад]`; у вида в отказе — `[Повторить, Назад, В начало]`. У `windowed` раскладка не закреплена (тест листает «Ещё»).
8. Отпечаток экрана при непустом пути считается с «Назад»: после перезапуска действие на неизменившемся виде исполняется сразу, путь переживает перезапуск.

Существующие тесты путь не меняет (чтение и прогон на черновике, 1485 прежних зелёные): в сторис «Назад» — действие `prev` списка при пустом пути; приёмка сравнивает исходы и состояние; 14 снимков идут через `compose(view, false)`; тесты показа и исходов проверяют текст и операции журнала. Оговорка: строка мусора «запись неизвестного вида» `{ ref, kind: 'back', label }` в `conversation-snapshot.test.ts` остаётся мусором (нет `screen`), имя неточно — автору шага D переименовать строку, ожидание не менять. Тесты ловят 9 мутаций черновика (путь как история, без обрезки, без предела, вход и home без сброса, `back` без сброса черновика, запись `back` с чужого экрана, отпечаток без «Назад», проба следующего элемента при отказе).

### Шаг D — путь и «Назад» (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `2b9593c`

Гейт orchestrator: `bun run check` зелёный два прогона подряд — biome 397 файлов, `tsc` чистый, 1515 pass, 0 fail, 117 файлов, 14 снимков; `smoke: ok` (`dmg-ui/chat-ui` — 18, `chat-ui/testing` — 4). Red-тесты шага A3 зелёные; из тестов правилась одна строка мусора схемы (переименована в «запись back без номера экрана», добавлена строка с `kind: 'jump'`). `packages/core`, `tg-bot`, `package.json`, `view/`, `message/`, `limit/`, `messenger/`, `dialog/`, `testing/`, `acceptance/`, README, `llms.txt`, гайды — без изменений. В `docs/decisions.md` — D-UI-53, в `debt.md` — DEBT-UI-20.

Ответственность: путь создаёт и пишет в снимок `Conversation`; точки пути (уход, сброс, «Назад») — `ConversationScreens` (`openJson`, `enter`, `home`, `resume`, `back`); правило пути (тот же экран, обрезка, предел) — `ConversationPath`; вариант «Назад» кладёт `ScreenComposer` по флагу `!path.empty()` — и при показе, и при пробуждении (отпечаток — с «Назад»).

Отличия от формы решения 4 (приняты): параметр `leave` назван `left` (слово `from` ловит сканер импортов); добавлен `ConversationScreens.enter()` (сброс пути и открытие), `open` стал приватным; конструктор пути обрезает вход до `MAX_PATH`. С толкованиями A3 расхождений нет. Публичные экспорты — прежние 18 значений; в типах — вид сигнала `back`, запись `back`, поле `path?`.

Находки (аудиту и ревью): в `back()` элемент снимается с пути до `restore`, в `openJson` путь меняется до `runtime.open` — при броске порта путь в памяти беседы уже сдвинут (того же рода, что замена живого экрана до показа); теста нет.

Что знать шагу A4: в сторис «Назад» — действие `prev` списка, путь на списке пуст; переход по ссылке уведомления (запись `open`) растит путь; приёмку путь не задевает.

### Шаг A4 — переезд сверки на беседу (`dmg-test-designer`, Opus, 2026-11-17)

Прогон orchestrator на `2b9593c`: `biome` зелёный (397 файлов), `tsc` чистый, 1517 pass, 1 fail (1518 тестов, 117 файлов), 14 снимков; красный только `DocsLinkChecker` — две ссылки на переименованную сторис (`docs/guides/channel-package.md:136`, `docs/guides/story-screen-notification.md:127`), их правит шаг E. Прод-код не тронут; таймеров в новых тестах нет. Сторис, приёмка и шаги ввода на беседе зелёные на обоих мессенджерах без правки кода — находок автору нет. Коммит — вместе с шагом E.

Старый тест → где теперь:

- `testing/dialog-story.test.ts` → `testing/conversation-story.test.ts` (`git mv`): «сторис на беседе: задачи A, поручение B, перечитывание и уведомления от имени B» на `editing` и `windowed`, `Conversations` + `MemoryConversationStore`, один реестр представлений и один `exampleCodes()`; уведомления — записывающая `NotificationDelivery`; ожидание — `bus.delivered()` и `conversations.settled()`.
- `dialog/dialog-steps.test.ts` → `conversation/conversation-steps.test.ts` (`git mv`): четыре сценария на `Conversation`, каждый на двух мессенджерах (8 тестов); дублями не оказались (ветки «черновик есть, запись не его поля» и «текст основному действию с несколькими полями» больше нигде не проверяются). Имя второго: «— вопрос поля снова, не бросок».
- `acceptance/channels-story.test.ts` — тело `onDialog` на беседе (`editing`, доставка уведомлений — пустая заглушка); имена тестов, `onPages`, сравнения — прежние; нажатие ищет вариант только в живом месте (строже).
- DEBT-UI-17, удалены дубли: `messengers-boundary.test.ts` — схема и круг JSON наборов (→ `capabilities-schema.test.ts`), журналы сценария (→ `memory-messenger.test.ts`), сообщение через страж на обоих (→ `limited-messenger.test.ts`, `message-fit.test.ts`, `text-trimmer.test.ts`); остался «подставные мессенджеры различимы тестом возможностей». `limited-messenger.test.ts` — «лимит текста без вариантов — warn с limit text» (→ `message-fit.test.ts` и тест точного `meta`).

Проверки сторис: заменены равносильными — `suspend()` → экземпляр живого экрана из снимка в хранилище; число реплик B → журнал B и `chat(B)` (2 строки у `editing`, 3 у `windowed`); «Экран уже закрыт» — текст ответа на нажатие у `editing`, заметка у `windowed`; «нет варианта» — по подписям всех страниц живого места; `request:r-N` — id запроса из сигнала; входящие — число уведомлений по получателю. **Снято:** текст уведомлений «Вам назначена задача», «Поручение выполнено» и подпись ссылки «Назначенные мне» во входящих — вместо них имя уведомления, получатель, данные и ссылки; тексты держат снимки `testing/example/__snapshots__` и (для «назначена») `dialog-delivery.test.ts`; вернутся в сторис с уведомлениями беседы.

Отличие `windowed`: «Ещё» за сторис нажимается 16 раз (у `editing` — 0, тест закрепляет); каждый показ в живое место — новое сообщение; «Экран уже закрыт.» — заметка; проактивный показ B — новое сообщение. Ссылка-фикстура `checks/core-import-scanner.chat-ui.test.ts:106` (`testing/dialog-story.test.ts` строкой) — зелёная, переименует шаг E.

### Аудит безопасности (`dmg-security-auditor`, Opus, 2026-11-17) — диапазон `a928174..2b9593c`

Находок `error` нет: обхода допуска, утечек в лог и броски, двойного исполнения и обхода подтверждения не найдено. `restore` ядра не слабее `open` (адрес — кодеком, загрузка — заново под свежим контекстом и `callers.resolve`), запись `back` привязана к номеру живого экрана, реакции — только константы, ключ следа — только вход хэша, `peer` фиксирован на беседу.

`warn` — решения orchestrator (все — в правку до ревью):

1. **Снимок перестаёт записываться из-за данных экрана.** В месте хранится сообщение до подгонки стражем; фрагмент длиннее 65 536 знаков или больше 1024 фрагментов — схема отвергает весь снимок (`badSave`), в хранилище остаётся прежний (старые `seen`, номера, ссылки). **Решение:** `message` места кладётся в снимок, только если проходит схему сообщения; иначе — место без `message` (после перезапуска `retire` пропускается). Тест «экран с текстом больше предела — снимок записан».
2. **Размер элемента пути не ограничен** — до 17 копий состояния экранов в снимке. **Решение:** предел длины JSON элемента пути (`MAX_STEP_LENGTH`), сверх — элемент в путь не кладётся (путь прежний); в D-UI-53 и гайд §10. Тест.
3. **Нет теста: «Назад» на экран, загрузка которого теперь отказывает.** **Решение:** тест — вид в отказе, текста прежнего показа нет.

`info`: путь сдвигается до `restore`/`open` — при броске порта сдвиг попадает в снимок (**решение: правим** — `pop`/`leave` после успешного `restore`/`open`, тест); хэш ключа следа мало что скрывает при открытых адресе и состоянии в `instance` и `path` (хранилище доверенное — без правки); `NotificationPresenter` бросает `ValiError` со значением данных — сейчас безопасно (лог пишет только `error.name`), сохранить при уведомлениях беседы (вход Ф5).

### Шаг E — сверка и документы (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `0283791` (вместе с A4)

Гейт orchestrator: `bun run check` зелёный два прогона подряд — 1518 pass, 0 fail, 117 файлов, 14 снимков; `smoke: ok`. Прод-код не менялся (кроме шапки `src/index.ts`), охраняемые пути чистые, слов трека в diff нет.

Документы: гайд `channel-package.md` — §4 (три способа показа и таблица исходов, вид в отказе, реакции), §5 «Представление, показ и граф» (`ScreenPresenter.for`/`.of`, `ViewKit`, `ChatViews.of`/`over`/`presented()`, на месте или новым, след, путь и «Назад»), §10 (пределы по `conversation.const.ts`), §11 (сторис на двух мессенджерах, `MemoryMessenger.chat`); `story-screen-notification.md:127`; README и `llms.txt` — состав `dmg-ui/chat-ui` по `index.ts`; D-UI-48 уточнён; DEBT-UI-16 сужен, DEBT-UI-17 удалён.

Расхождения брифа с кодом — документы написаны по коду: `knock()` пока никто не зовёт (уведомления беседы — Ф5), в гайде уведомление среди сбивающего положение не названо, в D-UI-51 оговорено; `refused` локального действия — текст отказа без своего текста представления; `exited` — «в место» по общему правилу. Точечно поправлены D-UI-50 («Назад» в виде в отказе — только при непустом пути) и D-UI-51 (заметка сбивает положение, только если доставлена).

Находки автора — в правку вместе с находками аудита: D-UI-43 устарело («всё показываемое — новым сообщением», сигналы без `back`); устаревшие имена в фикстурах сканеров; шапка `testing/index.ts` без `ChatLine`.

### Правки по аудиту (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `15ddd4e`

Гейт orchestrator: `bun run check` зелёный два прогона подряд — 1524 pass (+6), 0 fail, 117 файлов, 14 снимков; `smoke: ok`; охраняемые пути чистые; ожидания существующих тестов не менялись (кроме синтетических строк сканеров).

1. Снимок при большом сообщении: `PlaceMessageSchema` — экспорт `conversation-snapshot.ts`; `ConversationOutput.toJSON` кладёт сообщение места в снимок только при `v.is(PlaceMessageSchema, …)`; в памяти сообщение остаётся (`retire` до перезапуска — как раньше). Тест в `conversation-show.test.ts` (был красным: снимка в хранилище не было).
2. Предел элемента пути: `MAX_STEP_LENGTH = 8192` (наружу не экспортируется), проверка в `ConversationPath.leave` после правил «тот же экран» и «обрезка». Два теста на классе в `conversation-path.test.ts`.
3. «Назад» на экран, загрузка которого отказывает: тест зелёный без правки кода — вид в отказе («Повторить», «Назад», «В начало»), текста прежнего показа нет, заметки «не восстановлен» нет.
4. Путь меняется после успеха: `ConversationPath.top()` (чтение без снятия), `pop()` — `void`; `back()` снимает элемент после ответа `restore`; `openJson()` — `start` (открытие экземпляра) → `leave` → `present` (смена живого экрана и показ). Два теста с броском порта контекста (были красными).
5. Документы: D-UI-53 (предел элемента, «после успеха»), D-UI-51 (сообщение места в снимке — по схеме), D-UI-43 приведено к факту (сигнал `back`, правило показа — ссылка на D-UI-51, ответ на нажатие — на D-UI-54); гайд §10 и §5; шапка `testing/index.ts` — `ChatLine`; имена в фикстурах сканеров.

Оставлено как есть: `enter()` и `home()` сбрасывают путь до открытия (совпадает с намерением собеседника); бросок показа после успешного открытия — путь уже сдвинут (экземпляр открыт).

### Ревью фазы (`dmg-reviewer`, Opus, 2026-11-17) — диапазон `a928174..15ddd4e`

Вердикт: фазу можно закрывать; `error` нет; все 11 критериев приёмки выполнены (1524 pass, 117 файлов, 14 снимков байт в байт; охраняемые пути пусты; слов трека и мессенджеров нет; формы совпадают с решениями с учётом принятых отличий; документы сходятся с кодом).

`warn` (в правку): показ новыми, при котором ничего не доставлено, стирает место после `retire` (`conversation-output.ts:158-166`) — у мессенджера, где `retire` убирает варианты, собеседник остаётся без вариантов; при недоставке `update` место сохраняется — несимметрично. Решение: место прежнее, тест.

`info` — решения orchestrator:

1. Пробуждение: отложенный экран сбрасывается до сборки показа, бросок сборщика теряет экран из снимка — **в правку** (тест).
2. Поля `PlaceJson` повторены в `LiveScreenJson` — **в правку** (пересечение).
3. Два `switch` «имя цели» варианта (`screen-composer.ts:151`, `screen-fingerprint.ts:37`) — **в правку**, если правило одно.
4. Текст броска `conversation-replies.ts:203` без префикса класса — **в правку**.
5. `ComposedScreen` в `screen-composer.ts`, а не в `view.types.ts` — оставлено (форма решения 1.5).
6. Git записал два переезда как удаление и добавление (история по `--follow` не видна) — принято, проверки по спискам A2 и A4 не потеряны.
7. `FaultyMessenger.update` в `conversation.test.ts` вне списка A2 — принято (проактивный показ идёт через `update`, ожидание не ослаблено).
8. D-UI-45 перечисляет состав снимка без пути и полей места — **в правку**.
9. Граничные случаи без тестов — **в правку** два: проактивный показ при непустом пути; «Назад» у экрана из снимка с изменившимся видом.

Кандидаты в чистку тестов — **в правку** (TST-08): половина про подтверждение в «вопрос поля и подтверждение — в живом месте…» (`conversation-show`); порядок «Назад» последним в тесте пути (есть у сборщика); «back при пустом пути — живой экран снова» слить с «…сбрасывает черновик». Подписи вида в отказе на трёх уровнях — оставлено (разные уровни: сборщик, исход, путь).

### Правки по ревью и итог фазы (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `c47efaf`

Гейт orchestrator: `bun run check` зелёный — biome 397 файлов, `tsc` чистый, 1527 pass, 0 fail, 117 файлов, 14 снимков без изменений; `smoke: ok` (`dmg-ui/chat-ui` — 18, `chat-ui/testing` — 4); охраняемые пути чистые.

1. Показ новыми, не доставивший ни одного сообщения, место не меняет (`ConversationOutput.place`): следующий показ правит прежнее место и возвращает варианты. Тест в `conversation-show.test.ts` (был красным: в снимке `handles: []`).
2. Бросок сборщика при подъёме экрана из снимка (`ConversationScreens.wake`): отложенный экран сбрасывается после удачной сборки, экземпляр при броске закрывается. Тест в `conversation.test.ts` (был красным: у снимка нет `screen`).
3. Тесты граничных случаев (зелёные сразу): проактивный показ при непустом пути — «Назад» остаётся; экран снимка с изменившимся видом — «Назад» нового показа ведёт на экран из пути.
4. `LiveScreenJson = { … } & PlaceJson`; имя цели варианта — один метод `ScreenComposer.target` (отпечатки не изменились); префикс класса в тексте броска `ConversationReplies`.
5. Чистка дублей: подтверждение — только в таблице исходов (две недостающие проверки перенесены туда); тест пути о варианте «Назад» сужен до записи `back` и появления варианта; два теста «back при пустом пути» слиты.
6. D-UI-45 — в составе снимка названы поля места и путь; D-UI-51 — фраза о недоставленном показе.

**Итог фазы.** Коммиты `dmg-ui`: `df3cbfd`, `3333b03`, `2b9593c`, `0283791`, `15ddd4e`, `c47efaf`. Тесты 1384 → 1527, 113 → 117 файлов, 14 снимков байт в байт. Покрытие новых файлов `view/` и `conversation/` — от 88,7 % строк (`conversation-outcomes.ts`), остальные выше 92 %. Решения D-UI-50…54, уточнены D-UI-43, 45, 48; долг: DEBT-UI-17 погашен, DEBT-UI-16 сужен, DEBT-UI-20 добавлен. Критерии приёмки 1–11 — выполнены (таблица ревью).

**Входы следующим фазам** (сверх раздела «Риски для следующих фаз»):

- **Ф5 (уведомления беседы):** `ConversationOutput.knock()` готов и никем не вызывается — его зовёт доставка уведомления (уведомление сбивает положение места, D-UI-51). Ссылка уведомления — запись `open`: растит путь, как переход. `NotificationPresenter` бросает `ValiError` со значением данных — лог беседы пишет только `error.name`, это сохранить. В сторис на беседе текст уведомлений не проверяется (записывающая `NotificationDelivery`) — вернуть проверку текста во входящих беседы; тогда же уходит фасад (`Dialog`, `DialogChannel`, `DialogDelivery`, `ReplyMessenger`) и DEBT-UI-16, тесты `dialog-delivery`, `dialog-resume` переезжают.
- **Ф8 (порт Bot API):** сигнал `back` строит пакет мессенджера (команда или кнопка); `retire` получает прежнее сообщение с вариантами и ссылкой нажатого (`chosen`) — порт решает, как показать «после ухода»; показ, не доставивший ничего, место не меняет; реакции на нажатие уходят текстом ответа, если у мессенджера он есть (`pressAnswer`), иначе заметкой; на каждое нажатие — ровно один ответ.
- **Пределы:** путь — 16 элементов, элемент — до 8192 знаков JSON (сверх — в путь не кладётся: «Назад» с следующего экрана ведёт на более ранний); сообщение места сверх пределов схемы в снимок не идёт.
- Оставлено осознанно: `enter()` и `home()` сбрасывают путь до открытия экрана; `ComposedScreen` живёт в `screen-composer.ts`.
