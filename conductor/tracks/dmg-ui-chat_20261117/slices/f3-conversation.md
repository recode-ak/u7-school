# Бриф Ф3: f3-conversation — беседа: состояние, сигналы, сбор входа

Репо: `~/dev/tools/dmg/dmg-ui`, база `8a6a846`. Базовая линия после Ф2: 1244 pass, 103 файла, 14 снимков. Правила `rules.md` dmg-core применяются только там, где на них ссылаются документы пакета (ID — в разделе «Правила»). Образца нет: формы ниже — контракт для red-тестов и автора. Черновик — `dmg-tech-lead` (Opus), решения — orchestrator. План фазы дополнен задачей «Фасад диалога» (шаг E, вопрос С3); задача «Беседа» идёт двумя шагами — C1 и C2.

## Границы

- **Меняем:**
  - новый каталог `packages/chat-ui/src/conversation/**`;
  - `packages/chat-ui/src/dialog/{dialog.ts,dialog.types.ts,dialog-channel.ts,dialog-identity.ts,dialog-delivery.ts,dialog-replies.ts}` — только в шаге E (диалог становится фасадом над беседой, решение 7); удаляются `dialog/ref-table.ts`, `dialog/input-draft.ts` (их тесты переезжают в A2 и A4 через `git mv`);
  - `packages/chat-ui/src/index.ts` (экспорты — в шагах C2 и E);
  - ядро точечно: `packages/core/src/runtime/screen-runtime.ts` (+ `.const.ts`), `packages/core/src/screen/action-context.types.ts`, `packages/core/src/server/{server.types.ts,render-contexts.ts,index.ts}`, `packages/core/src/index.ts` (тип `Place`);
  - тесты: новые в `conversation/`, `packages/core/src/server/render-contexts.test.ts`, дополнения в `packages/core/src/runtime/screen-runtime.test.ts`, `checks/package-manifest.chat-ui.test.ts`, `checks/package-manifest.test.ts` (одно имя в списке `dmg-ui/server`);
  - документы из раздела «Решения пакета и документы».
- **Не трогаем:**
  - тесты диалога и приёмку: `packages/chat-ui/src/dialog/{dialog,dialog-steps,dialog-resume,dialog-delivery,dialog-graph-provider}.test.ts`, `packages/chat-ui/testing/dialog-story.test.ts`, `acceptance/**` — они сверка фасада (решение 7) и проходят без правок;
  - `packages/chat-ui/src/{message,limit,messenger}/**`, `packages/chat-ui/testing/**` (кроме нужды в новом помощнике теста — тогда эскалация), `dialog/dialog-views*.ts`, `dialog/dialog-renderer.ts`, `dialog/dialog-graph-provider*.ts`;
  - ядро вне перечисленного; страничный канал `packages/core/testing/page/**` (его `PagePlace` остаётся, см. Т6); `packages/tg-bot/**`; `package.json` (входы прежние, зависимостей нет).
- **Снимки:** 14 снимков совпадают байт в байт: `DialogRenderer` и `DialogReplies` не меняются по смыслу.
- **Граница с Ф4 и Ф5** — решение 8; политики показа здесь не делаются.
- **Текст в репо пакета:** нельзя «бриф», «Ф<N>», «фаза N», «ФР-N», «критерий N», «расхождение N», `conductor/`, `u7-school`, кириллические `Т-N`/`С-N` (`checks/track-references.ts:7-19`). Тесты называем по содержанию, а не по номеру критерия.
- **Слова мессенджеров** в `packages/chat-ui` запрещены (`checks/channel-word-scanner.ts:47-67`): `telegram`, `tg`, `whatsapp`, `slack`, `discord`, `viber`, `grammy`, `telegraf`, `baileys`, `twilio`, `webhook`, `keyboard`, `markup`, `mrkdwn`, основы `телеграм`, `ватсап`, `вотсап`, `слак`, `клавиатур`. В **ядре** (`packages/core/src`) запрещены ещё и `сообщени*`, `кнопк*`, `страниц*`, `чат`, `бот`, `button`, `page`, `url`, `chat`, `bot` (`checks/channel-word-scanner.ts:14-40`): правки ядра — без этих слов в коде и комментариях.
- **Ловушка сканера импортов** (DEBT-UI-5): слово `from` в обратных кавычках с текстом после него в JSDoc сканер принимает за импорт.

## Решения брифа

### 1. Сигналы беседы — `conversation/conversation.types.ts`

1.1. **Сигнал — данные, которые мессенджер строит из своего апдейта.** Общая часть не разбирает сырой ввод транспорта: форму держит тип, пределы — беседа (1.4).

```ts
/** Вид вложения: только место, до действия не доводится. */
export type AttachmentKind = 'file' | 'audio' | 'image' | 'video';
/** Вложение: вид и непрозрачный идентификатор содержимого у мессенджера. */
export type Attachment = { readonly kind: AttachmentKind; readonly handle: string };

/** Общая часть каждого сигнала. */
export type SignalHead = {
  /** Идентификатор для отсева повтора: уникален у мессенджера; до `MAX_SIGNAL_ID` символов. */
  readonly id: string;
  /** Собеседник — ключ беседы; непрозрачная строка мессенджера. */
  readonly peer: string;
  /** Личность транспорта отправителя; uuid даёт порт проекта `people`. */
  readonly sender: string;
};

export type ConversationSignal =
  | (SignalHead & { readonly kind: 'enter'; readonly entry: string; readonly param?: string })
  | (SignalHead & { readonly kind: 'text'; readonly text: string })
  | (SignalHead & { readonly kind: 'press'; readonly ref: string; readonly press: string })
  | (SignalHead & { readonly kind: 'attachment'; readonly attachment: Attachment })
  | (SignalHead & { readonly kind: 'cancel' });
```

- `enter.param` — место под параметр точки входа (ссылка входа с параметром); в этой фазе никуда не передаётся: у `EntrySpec` ядра адрес фиксирован (`packages/core/src/manifest/ui-app-def.types.ts:9-14`). Отображение параметра в адрес — фаза точек входа.
- `press.press` — идентификатор нажатия для `MessengerPort.answer` (непрозрачен, в лог не идёт).
- Вида `back` здесь нет: «Назад» — фаза политик; вид добавится в объединение без слома (сигналы строит мессенджер, разбирает только `chat-ui`).

1.2. **Поведение по видам** (политика показа — решение 8):

| сигнал | живого экрана нет | экран есть, черновика нет | черновик есть |
|---|---|---|---|
| `enter` | открыть вход | открыть вход (черновик и экран заменяются) | то же |
| `text` | открыть вход `home` | основному действию (первое поле — решение 6) или «Выберите вариант.» | ответ текущему полю |
| `press` | по таблице ссылок (2.5) | по таблице ссылок | по таблице ссылок |
| `attachment` | заметка «Вложения здесь не принимаются.» | то же | то же, поле ждёт дальше |
| `cancel` | ничего не показывается | показать живой экран | черновик сброшен, «Ввод отменён.» и живой экран |

Неизвестный вход (`enter.entry` нет в `app.entries`) — заметка «Такого входа нет.», не бросок (внешний ввод, ERR-01). На каждое `press` — ровно один `answer(peer, press)` после обработки, без текста: текст ответа по исходу — политика следующей фазы.

1.3. **Очередь на беседу.** Сигналы одной беседы и её проактивные показы (перечитывание живого экрана по событию) идут строго по одному, в порядке поступления; беседы разных собеседников друг друга не ждут. Реализация — как `InstanceQueue` ядра (`packages/core/src/runtime/instance-queue.ts:5-13`): хвост промиса, отказ задачи очередь не рвёт. Очередь живёт в `Conversation` (её использует и фасад диалога).

1.4. **Отсев повтора и пределы входа** — класс `SeenSignals` (`seen-signals.ts`), данные в снимке:

```ts
export class SeenSignals {
  constructor(ids?: readonly string[]);       // из снимка
  /** Новый id — true и запомнен; повтор — false. Сверх предела вытесняется самый старый. */
  accept(id: string): boolean;
  toJSON(): readonly string[];                // не длиннее MAX_SEEN, старые первыми
}
```

- `MAX_SEEN = 128` идентификаторов на беседу, `MAX_SIGNAL_ID = 256` символов; `MAX_SIGNAL_TEXT = 65_536` символов у `text` (как строка клиента страничного канала, `docs/guides/channel-package.md:83`).
- id длиннее предела или текст длиннее предела — сигнал отвергнут: `warn` без данных (`{ messenger, kind, reason: 'signalId' | 'text' }`), без броска, `answer` на `press` всё равно уходит.
- Повтор — сигнал не исполняется, не показывается и не отвечается (первый уже ответил). Отметка «видел» ставится при начале обработки, сохраняется со снимком после неё (Т9).

### 2. Таблица ссылок — данные — `conversation/ref-table.ts`

2.1. **Запись таблицы — JSON.** Цель ссылки больше не держит `ScreenInstance` и `InputDraft` (`dialog/dialog.types.ts:70-104`): экран и черновик адресуются номерами беседы.

```ts
/** Номер экрана или черновика беседы: растёт с каждым открытым экраном и начатым черновиком, хранится в снимке. */
type Serial = number;

export type RefEntry =
  | { readonly ref: string; readonly kind: 'action'; readonly screen: Serial; readonly revision: number; readonly action: string; readonly label: string }
  | { readonly ref: string; readonly kind: 'local'; readonly screen: Serial; readonly revision: number; readonly local: string; readonly label: string }
  | { readonly ref: string; readonly kind: 'confirm'; readonly screen: Serial; readonly revision: number; readonly action: string; readonly yes: boolean; readonly input: unknown; readonly label: string }
  | { readonly ref: string; readonly kind: 'choice'; readonly draft: Serial; readonly field: string; readonly value: string | number | boolean; readonly label: string }
  | { readonly ref: string; readonly kind: 'skip'; readonly draft: Serial; readonly field: string; readonly label: string }
  | { readonly ref: string; readonly kind: 'page'; readonly of: 'screen' | 'field'; readonly owner: Serial; readonly page: number; readonly label: string }
  | { readonly ref: string; readonly kind: 'open'; readonly address: AddressJson; readonly label: string };
/** Цель без ссылки — то, что передаётся в `add`. */
export type RefTarget = /* RefEntry без поля ref — объединение без утилит типов, перечислено явно в файле */;
```

- «Адрес» записи экрана — номер экрана беседы (`screen`), а не `AddressJson`: тот же адрес, открытый заново, — другой экземпляр, и старая ссылка на него должна давать «Экран уже закрыт», как сейчас (`dialog.test.ts` «moved — … старая ссылка — «Экран уже закрыт»»). Адрес живого экрана хранит запись живого экрана (3.1).
- `label` хранится ради отпечатка и вида «после ухода» (фаза политик), в лог не идёт.
- `input` у `confirm` — собранный вход (данные собеседника) — только в снимке, не в логе.
- `RefTarget` перечисляется явно семью вариантами без `Omit`/`Distributive` (простые типы).

2.2. **Ссылка = эпоха + счётчик** (вопрос С4, рекомендация A):

```ts
export class RefTable {
  /** `epoch` — новая на каждое воплощение беседы: при создании и при каждом восстановлении из снимка. */
  constructor(epoch: string, entries?: readonly RefEntry[]);
  /** Новая ссылка: `${epoch}${counter.toString(36)}`; сверх MAX_REFS вытесняется самая старая запись. */
  add(target: RefTarget): string;
  /** Запись по ссылке; не выдавалась или вытеснена — undefined (внешний ввод, не бросок). */
  entry(ref: string): RefEntry | undefined;
  /** Записи экрана `screen` с ревизией `from` переходят на `to` (вид после восстановления совпал, решение 4). */
  rebase(screen: Serial, from: number, to: number): void;
  /** Для снимка: записи, старые первыми, не больше MAX_REFS. */
  toJSON(): readonly RefEntry[];
}
```

- Эпоха — `REF_EPOCH_LENGTH = 5` знаков `[a-z0-9]`, порт `epochs: () => string` в спеке беседы; по умолчанию — `crypto.getRandomValues` (глобальный объект, не импорт). Тест подставляет свои эпохи.
- Счётчик в памяти воплощения начинается с 1 и только растёт; в снимок не пишется: после восстановления новая эпоха, и ни одна новая ссылка не совпадёт с выданными раньше — даже если снимок после их выдачи не успел сохраниться (сбой между показом и записью) и даже если записи вытеснены пределом.
- Длина ссылки не больше `MAX_REF_LENGTH = 16` (5 + 11 знаков base36 для `Number.MAX_SAFE_INTEGER`); только `[a-z0-9]` — это обещание D-UI-38 (`options.ref` в символах ASCII). Сборка беседы при `capabilities.options.ref < MAX_REF_LENGTH` — бросок (дефект сборки), иначе бросит `MessageFit` (`packages/chat-ui/src/messenger/message-fit.ts`, D-UI-39).
- Предел `MAX_REFS = 256` записей; вытесняются старейшие (порядок выдачи). Ссылки живого экрана и текущего шага — самые свежие и не вытесняются, пока на одном показе меньше `MAX_REFS` вариантов (у подставных — до 100).
- Совпадение эпох двух воплощений одной беседы — вероятность 36⁻⁵ на восстановление; и даже тогда старая запись должна ещё лежать в таблице, а счётчик — совпасть.

2.3. **Что гасится:** рост `RefTable` без предела и удержание закрытых экземпляров (`dialog/ref-table.ts:3-10`, `dialog/dialog.ts:39-40`) — часть DEBT-UI-10 про таблицу ссылок; старый `RefTable` удаляется в шаге E.

2.4. **Отпечаток показанного вида** — `screen-fingerprint.ts` (вопрос С1, рекомендация A):

```ts
export class ScreenFingerprint {
  /** SHA-256 (hex) канонического JSON показанного вида: текст вида без заметки и варианты (вид, имя, подпись) без ссылок. */
  static async of(shown: ShownScreen): Promise<string>;
}
/** Что человек видел на экране: текст тела и варианты вида, без заметки перед видом и без ссылок. */
export type ShownScreen = {
  readonly text: FormattedText;
  readonly options: readonly { readonly kind: 'action' | 'local' | 'retry'; readonly name?: string; readonly label: string }[];
};
```

- Хэш — `crypto.subtle.digest` (глобальный WebCrypto: Bun, браузер; новых зависимостей нет).
- Заметка перед видом («Экран обновился.», текст отказа поля) в отпечаток не входит: иначе экран, показанный с заметкой, после перезапуска всегда считался бы изменившимся.
- Цель варианта (вид и имя действия) входит: одинаковая подпись у другого действия — другой вид.

2.5. **Нажатие — по записи** (проверки по порядку):

1. ссылки нет — «Такого варианта нет.» (как `dialog.ts:97-104`);
2. `action`/`local`/`confirm` чужого экрана (`screen` ≠ номер живого) — «Экран уже закрыт.» без вызова ядра;
3. `local` с ревизией ≠ ревизии живого — как `stale`: вид с пометкой «Экран обновился.» (у локального действия ядро ревизию не проверяет — `packages/core/src/runtime/screen-instance.ts:160-192`, проверяет беседа; так «изменился после перезапуска» одинаков для действий и локальных действий);
4. `action` — черновик по полям (решение 6) или сразу `act` с ревизией записи (ядро даёт `stale` при несовпадении, `packages/core/src/runtime/action-run.ts:46-48`);
5. `choice`/`skip`/`page` чужого черновика или чужого поля — тот же вопрос заново с «Действие сейчас недоступно.» (как `dialog.ts:141-160`);
6. `open` — открыть адрес (`AddressCodec.decode`, отказ — «Прежний экран не восстановлен — начнём сначала.» и вход `home`, как `dialog.ts:362-370`).

### 3. Снимок беседы, хранилище — `conversation/conversation-snapshot.ts`, `conversation-store.types.ts`, `memory-conversation-store.ts`

3.1. **Снимок — данные по схеме valibot**, явный тип плюс `GenericSchema<unknown, ConversationSnapshot>` (образец — `MessengerCapabilitiesSchema`, `packages/chat-ui/src/messenger/capabilities-schema.ts`):

```ts
export type LiveScreenJson = {
  readonly serial: number;
  /** Снимок экземпляра ядра как есть: адрес, состояние и ревизию проверяет `ScreenRuntime.restore` (D-UI-21). */
  readonly instance: unknown;
  /** Отпечаток вида, показанного последним (2.4). */
  readonly shown: string;
  /** Сообщения живого экрана у мессенджера — для политик показа. */
  readonly handles: readonly MessageHandle[];
  /** Страница вариантов экрана при листании (решение 6). */
  readonly page: number;
};

export type DraftJson = {
  readonly serial: number;
  readonly screen: number;                     // номер экрана, чьё действие собирается
  readonly target: { readonly kind: 'action'; readonly action: string; readonly revision: number }
                 | { readonly kind: 'local'; readonly local: string; readonly revision: number };
  readonly fields: readonly ActionField[];     // поля на момент начала черновика
  readonly values: Readonly<Record<string, string | number | boolean>>;
  readonly answered: readonly string[];
  readonly page: number;                       // страница вариантов текущего поля
};

export type ConversationSnapshot = {
  readonly version: 1;
  /** uuid владельца беседы — сверка с личностью сигнала, а не её источник. */
  readonly person: string;
  readonly serial: number;                     // последний выданный номер экрана и черновика
  readonly refs: readonly RefEntry[];          // ≤ MAX_REFS
  readonly seen: readonly string[];            // ≤ MAX_SEEN, каждый ≤ MAX_SIGNAL_ID
  readonly screen?: LiveScreenJson;
  readonly draft?: DraftJson;
};
```

- Схема строгая в пределах (`v.maxLength` на массивах и строках, `ref` — `/^[a-z0-9]{1,16}$/`, номера — целые `≥ 0`), нестрогая к лишним полям не нужна: снимок пишет только сам пакет. `instance` — `v.unknown()`: его проверяет ядро. `ActionField.initial` — `v.unknown()`.
- **Мусор в снимке** (не объект, чужая версия, запись не по схеме, массивы сверх предела) — снимок не принят целиком: `warn('chat-ui', CONVERSATION_TEXTS.badSnapshot, { messenger })` без данных, беседа начинается заново (новая эпоха ссылок), без броска. Частичного принятия нет: проще и безопаснее.
- **Экран снимка не восстановился** у ядра (адрес, ревизия) — заметка «Прежний экран не восстановлен — начнём сначала.»; затем сигнал `enter` исполняется как обычно, а любой другой сигнал поглощается открытием входа `home` (нажатие ссылки прежнего экрана не исполняется: экрана уже нет).

3.2. **Порт хранилища** (`conversation-store.types.ts`):

```ts
export type ConversationStore = {
  /** Снимок собеседника как есть (внешние данные); нет — undefined. */
  load(peer: string): Promise<unknown>;
  save(peer: string, snapshot: ConversationSnapshot): Promise<void>;
};
```

- Одно хранилище — на одно приложение мессенджера (ключ — `peer`), это записано в JSDoc и гайде.
- Хранилище доверенное: в снимке данные собеседника (черновик, вход подтверждения, uuid). Сбой `save`/`load` (бросок) — `error` без данных, беседа работает дальше в памяти (Т10).

3.3. **`MemoryConversationStore implements ConversationStore`** (`memory-conversation-store.ts`, вход `dmg-ui/chat-ui`: spec — «в пакете реализация в памяти»). Хранит строку `JSON.stringify` и отдаёт `JSON.parse` — круг через JSON доказывает JSON-представимость. Метод `put(peer, raw: unknown)` кладёт сырое значение как есть — для тестов мусора и переноса чужих снимков.

### 4. Нажатие на экране, показанном до перезапуска

4.1. **Почему без механизма это невозможно:** ядро после `restore` ставит ревизию снимка + 1 (`packages/core/src/runtime/screen-instance.ts:73`; тест `screen-runtime.test.ts:345-358`), а ссылка несёт ревизию показа. Значит, по контракту ядра каждая ссылка, выданная до перезапуска, даёт `stale`.

4.2. **Решение (С1, A): беседа сравнивает отпечаток вида и переносит ссылки, ядро не правится.**

1. Беседа поднимается из снимка (первый сигнал собеседника после перезапуска) и восстанавливает экран через `ScreenRuntime.restore` с контекстом личности на этот сигнал.
2. Отпечаток (2.4) вида восстановленного экземпляра сравнивается с `screen.shown` снимка.
3. Совпал — `refs.rebase(serial, R, R + 1)`, где `R` — ревизия снимка экземпляра: ссылки живого экрана снова действительны, экран заново не показывается, нажатие исполняется сразу.
4. Не совпал — переноса нет: нажатие действия даёт `stale` ядра (вид с пометкой «Экран обновился.», UC не вызван), нажатие локального — тот же исход от беседы (2.5 п. 3). Это и есть «экран обновляется с пометкой».
5. Ссылки прежних ревизий того же экрана (`< R`) не переносятся.
6. Черновик снимка восстанавливается как есть: ревизия его цели тоже переносится при совпадении (черновик — данные, `DraftJson.target.revision`).

4.3. **Восстановление ленивое:** беседа в памяти не поднимается до первого сигнала собеседника; до него проактивных показов по событию у неё нет (подписка живёт у экземпляра). Риск записан для фазы уведомлений.

### 5. Ядро — `packages/core`

5.1. **Предел ревизии при восстановлении (гасит DEBT-UI-3).** `ScreenRuntime.restore` (`packages/core/src/runtime/screen-runtime.ts:54-61`) дополнительно отвергает ревизию больше `MAX_REVISION = 2 ** 31 - 1` (константа в новом `screen-runtime.const.ts`, во вход не выводится): `err({ reason: 'malformed' })`, как у ревизии не целой `≥ 0` (D-UI-21). Ревизия экземпляра в памяти не ограничивается: 2³¹ загрузок одного экземпляра недостижимы, а снимок с большей ревизией при следующем восстановлении будет отвергнут, и канал уйдёт на вход.

5.2. **Место личности (вопрос С2, рекомендация A).**

Сейчас место (язык и пояс) — одна константа на канал: `DIALOG_PLACE` (`packages/chat-ui/src/dialog/dialog-channel.const.ts:13-16`), `DEFAULT_PLACE` страничного (`packages/core/testing/page/server/page-host.ts:21`); тип повторён дважды (`DialogPlace` — `dialog.types.ts:32-35`, `PagePlace` — `page-server.types.ts:21-22`), а сборку `RenderContext` из вызывающего и места каждый канал пишет сам (`dialog-identity.ts:35-46`). У человека своего места нет.

```ts
// packages/core/src/screen/action-context.types.ts
/** Место личности: язык и часовой пояс, в которых ей показывают экраны. */
export type Place = { readonly locale: string; readonly timeZone: string };
/** Контекст кода экрана — место личности; вызывающего код не видит. */
export type ActionContext = Place;

// packages/core/src/server/server.types.ts
/** Место личности по её uuid на сигнал; источник (профиль, язык транспорта) — проекта. */
export type PersonPlaces = {
  place(uuid: string, trace: Trace): Promise<Place>;
};

// packages/core/src/server/render-contexts.ts
/** Контекст рендера личности: место — из порта, признаки — `RenderFlags` вызывающего. */
export class RenderContexts<U extends Identified> {
  constructor(callers: RecipientCallers<U>, places: PersonPlaces);
  /** Вызывающий не разрешился — признаков нет (`delegate`, `readOnly` — false): вызов UC сервер всё равно отклонит. */
  of(uuid: string, trace: Trace): Promise<RenderContext>;
}
```

- Место берётся по uuid человека из транспорта: у заместителя — место того, кто работает, а не замещаемого (`RenderFlags` смотрит на `person()`, `render-flags.ts:8-20`).
- `Place` выводится во вход `dmg-ui` (тип), `PersonPlaces` (тип) и `RenderContexts` (значение) — во вход `dmg-ui/server`.
- Страничный канал не трогается (Т6); фасад диалога и беседа берут `RenderContexts` (шаг E и C2).
- `UiNotifier` места не знает и не узнаёт: данные уведомления от места не зависят, показ уведомления — дело канала (фаза уведомлений возьмёт `RenderContexts`).

### 6. Сбор входа — `conversation/input-draft.ts`, `conversation/option-layout.ts`

6.1. **Черновик — данные** (`DraftJson`, 3.1) с классом-обёрткой:

```ts
export class InputDraft {
  static start(serial: number, screen: number, target: DraftJson['target'], fields: readonly ActionField[]): InputDraft;
  static of(json: DraftJson): InputDraft;
  current(): ActionField | undefined;
  done(): boolean;
  /** Текст текущему полю: без вариантов — строка; с вариантами — по подписи, затем по номеру `1…n` во всём списке. Не подошло — false. */
  answer(text: string): boolean;
  choose(value: string | number | boolean): void;
  /** Обязательное поле — бросок (дефект беседы). */
  skip(): void;
  /** Повтор поля по замечанию `rejected`; поля нет во входе — false. */
  repeat(name: string): boolean;
  /** Страница вариантов текущего поля; сбрасывается на 0 при переходе к следующему полю. */
  turn(page: number): void;
  input(): Readonly<Record<string, string | number | boolean>>;
  toJSON(): DraftJson;
}
```

- Поведение — как у нынешнего `InputDraft` (`dialog/input-draft.ts`), его 5 тестов переезжают (`git mv`) и переписываются на данные; добавляются номер и страница.
- Номер: строка из цифр `1…n` после проверки подписи (подпись «2» у варианта важнее номера). Номер вне списка — `false`, поле ждёт дальше, вопрос заново с «Выберите вариант.».
- Типы полей, кроме строки и вариантов, по-прежнему не поддержаны (значение собирается строкой и отвергается схемой ядра — `input-draft.ts:3-9`).

6.2. **Раскладка вариантов сверх лимита** — чистый класс `OptionLayout`:

```ts
export type Layout =
  | { readonly kind: 'all' }                                          // всё кнопками
  | { readonly kind: 'pages'; readonly size: number; readonly count: number } // кнопки страницы + «Ещё» по кругу
  | { readonly kind: 'numbers'; readonly size: number; readonly count: number }; // номера в тексте + «Ещё», если страниц больше одной

export class OptionLayout {
  constructor(max: number);                       // capabilities.options.max
  /** `items` — варианты, `service` — служебные кнопки (у поля — «Пропустить»), `numbered` — разрешён ли выбор номером. */
  of(items: number, service: number, numbered: boolean): Layout;
}
```

Правило:
1. `items + service ≤ max` — `all`.
2. Иначе `size = max − service − 1` (одна кнопка «Ещё», листание по кругу); `size ≥ 2` — `pages`.
3. Иначе, если `numbered`, — `numbers`: варианты строками «1. …» в тексте вопроса, по `NUMBERED_PAGE = 10` на страницу, «Ещё» при нужде; служебные кнопки остаются.
4. Иначе — `pages` с тем `size`, что есть (`≥ 1`).

- Сборка беседы при `options.max < 3` — бросок (иначе «Ещё» и «Пропустить» не помещаются; у всех мессенджеров разбора `≥ 3`).
- Применяется к **вариантам поля** (`numbered: true`) и к **вариантам экрана** (`numbered: false`: свободный текст на экране — основному действию, номер там читается как текст). Так `MessageFit` не получает лишних вариантов и не отбрасывает действия с `error` (`message-fit.ts`, D-UI-39). Порядок и состав вариантов экрана (скрыть, переставить, «Назад») — представление следующей фазы; здесь — порядок вида: действия, локальные, «Повторить» (`dialog-replies.ts:66-93`).
- На `windowed` (3 варианта): поле с «Пропустить» — номерами; без него — страницы по 2; экран — страницы по 2.

6.3. **Свободный текст основному действию** — как `dialog.ts:79-93`: только если действие доступно и у него есть поля, и текст заполняет первое поле; иначе «Выберите вариант.» и UC не вызывается.

6.4. **Отмена** сбрасывает черновик (1.2). Ссылки шагов сброшенного черновика дальше дают «Действие сейчас недоступно.» (2.5 п. 5).

6.5. **Отвергнутый вход** — повтор поля из первого замечания с его текстом, как `dialog.ts:309-326`. Текст замечания (`FieldIssue.text` может повторять введённое, DEBT-UI-2) уходит только в беседу автора значения и не пишется в лог.

### 7. Учебный `Dialog` — фасад над беседой (вопрос С3, рекомендация A)

7.1. **Что делаем.** В шаге E `Dialog` сохраняет публичный облик (`replies`, `inbox`, `start`, `say`, `press`, `suspend`, `resume`, `notify`; конструктор — прежний `DialogSpec`, `dialog.types.ts:58-64`), но своей логики не держит: внутри — `Conversation` (решение 9) с внутренним `ReplyMessenger implements MessengerPort` (`dialog/reply-messenger.ts`), который превращает каждое `show`/`update` в `DialogReply` (`PlainText.of(message.text)` и варианты как есть), `retire`/`answer` — ничего.

- Возможности `ReplyMessenger`: `edit: false`, лимиты текста и вариантов с запасом (тексты и число вариантов учебного примера не режутся, раскладка — всегда `all`), `options.ref ≥ 16`, `initiative: always`. Так реплики и их порядок не меняются.
- `say`/`press` получают id сигнала от счётчика фасада; `peer` = `sender` = uuid личности.
- `start(entry)` с неизвестным входом — по-прежнему бросок (проверяет фасад до беседы, `dialog.ts:58-66`).
- `suspend()` — снимок живого экземпляра ядра (`InstanceJson`), нет экрана — бросок (`dialog.ts:107-109`); `resume(json)` — `Conversation.resume(json)`.
- `notify` становится `async` (ссылки уведомления ставятся через очередь беседы, `Conversation.link`); `DialogDelivery.deliver` ждёт его (`dialog-delivery.ts:25`). Тип `Dialog` во входе меняется только в этом (контракт не заморожен, D-UI-5).
- `DialogIdentity.context` строится через `RenderContexts` ядра с портом места-константой из `DialogChannelSpec.place` (`DialogPlace` становится псевдонимом `Place`).
- Удаляются `dialog/ref-table.ts`, `dialog/input-draft.ts`; внутренние `RefTarget`, `DraftTarget`, `ActTarget`, `ActiveDraft`, `ViewOption` из `dialog.types.ts` переезжают в беседу или удаляются.

7.2. **Почему.** Все тесты диалога, сквозная сторис и приёмка «одна сторис — два канала» (семь файлов, 32 теста) проходят без правок и становятся сверкой беседы — это и есть «сценарии прежних тестов диалога сверены списком» без копий (TST-08). Политики исходов переезжают в беседу, а не копируются. Снимки не меняются. Порт мессенджера получает первого потребителя — DEBT-UI-16 сужается (шаг E).

### 8. Граница с фазами политик и уведомлений

**Беседа этой фазы показывает сама и просто:**
- каждое показываемое — **новым сообщением** через `LimitedMessenger.show` (никогда `update` и `retire`); проактивный показ по перечитыванию — с `{ initiative: true }`;
- текст — строки `DialogReplies` над `DialogViews` (`dialog-replies.ts`, `dialog-views.ts`) в `TextBuilder.of(...)`; варианты — действия, локальные, «Повторить», варианты поля и «Пропустить», «Да»/«Нет», «Ещё» (6.2);
- исходы — таблица `Dialog.settle` и `Dialog.local` (`dialog.ts:217-301`) переезжает в беседу как есть: `exited` — заметка и вход `home`, `refused` — вид с отказом и «Повторить», `unavailable: unknown` — бросок (дефект беседы);
- пустое сообщение (пустой текст и нет вариантов) в порт не уходит (дополнение после ревью Ф2: пустую часть `MemoryMessenger` отвергает);
- недоставка (`Undelivered`) — `warn` без данных (`{ messenger, operation, reason }`), беседа идёт дальше; повтора нет;
- в записи живого экрана копятся `handles` его сообщений и отпечаток — заготовка для политик.

**Не делаем (фаза политик):** реестр представлений с выходом `Message | Message[]` и перекрытием мессенджера, правка на месте или новое по положению, `retire` с `chosen`, след в истории по ключу, путь переходов и «Назад», «В начало» у вида в отказе, текст ответа на нажатие по исходу, тест на каждый исход на двух мессенджерах, сторис на двух подставных мессенджерах.

**Не делаем (фаза уведомлений):** уведомление беседы, отсев по событию с пределом (`DialogDelivery.seen` остаётся — DEBT-UI-10 в этой части), экран после уведомления новым сообщением, перевод сторис и приёмки на беседу с подставным мессенджером и удаление фасада.

**Дорогу не закрываем:** `Conversation` выделяет показ в один внутренний класс `ConversationReplies` (вид → `Message` со ссылками), который фаза политик заменит реестром; снимок несёт `handles` и `version` для расширения необязательными полями.

### 9. Беседа и узел бесед — `conversation/conversation.ts`, `conversation/conversations.ts`

```ts
// conversation.ts — внутренний класс (во вход не выводится): одна беседа одного собеседника.
export type ConversationSpec = {
  readonly app: AnyUiAppDef;
  readonly runtime: ScreenRuntime;
  readonly contexts: { context(trace: Trace): Promise<RenderContext> };
  readonly traces: DialogTraces;
  readonly replies: DialogReplies;
  readonly messenger: MessengerPort;      // у узла бесед — LimitedMessenger
  readonly logger: ServerContext['logger'];
  readonly peer: string;
  readonly person: string;
  readonly home: string;
  readonly epochs: () => string;
};

export class Conversation {
  /** Возможности не годятся (options.max < 3, options.ref < 16) или нет входа home — бросок. */
  constructor(spec: ConversationSpec, snapshot?: ConversationSnapshot);
  /** Сигнал в очередь; повтор id — false и ничего. Дефект беседы — бросок наружу. */
  receive(signal: ConversationSignal): Promise<boolean>;
  /** Экран снимка — через `ScreenRuntime.restore`, отпечаток, перенос ссылок (решение 4). В очереди. */
  restore(): Promise<void>;
  snapshot(): ConversationSnapshot;
  /** Снимок живого экземпляра ядра; нет экрана — undefined. */
  screen(): InstanceJson | undefined;
  /** Открыть экран из снимка экземпляра (внешние данные): отказ — заметка и вход home. В очереди. */
  resume(instance: unknown): Promise<void>;
  /** Ссылка «открыть адрес» в таблице беседы (ссылки уведомления). В очереди. */
  link(address: AddressJson, label: string): Promise<string>;
  /** Очередь пуста — проактивные показы отработали (тесты без таймеров, TST-04). */
  settled(): Promise<void>;
  /** Подписка живого экрана снята, экземпляр закрыт. */
  close(): void;
}
```

```ts
// conversations.ts — узел бесед одного приложения мессенджера (вход dmg-ui/chat-ui).
export type ConversationsSpec<U extends Identified> = {
  readonly app: AnyUiAppDef;
  readonly codes: CodeLoaders;
  readonly server: UiServer<U>;
  readonly views: DialogViews;
  readonly observer: UiObserver;
  readonly messenger: MessengerPort;            // узел сам оборачивает его в LimitedMessenger
  readonly store: ConversationStore;
  readonly logger: ServerContext['logger'];
  /** Личность транспорта → uuid; не знаем — undefined. Единственный источник личности. */
  readonly people: (sender: string) => Promise<string | undefined>;
  readonly callers: RecipientCallers<U>;
  readonly places: PersonPlaces;
  /** Вход «в начало»; по умолчанию 'start'. */
  readonly home?: string;
  /** Бесед в памяти; по умолчанию 1000. */
  readonly limit?: number;
  readonly requestIds?: () => string;
  readonly epochs?: () => string;
};

export class Conversations<U extends Identified> {
  /** Нет входа home, возможности не годятся, представления другого набора — бросок при сборке. */
  constructor(spec: ConversationsSpec<U>);
  /** Внешний вход: не бросает (ERR-01). Обещание — после обработки и сохранения снимка. */
  receive(signal: ConversationSignal): Promise<void>;
  /** Все беседы в памяти отработали очередь. */
  settled(): Promise<void>;
  /** Снимки сохранены, подписки сняты, беседы выгружены. */
  close(): Promise<void>;
}
```

Порядок `receive` у узла:
1. Пределы сигнала (1.4) — отвергнутый сигнал: `warn`, на `press` — `answer`.
2. `people(sender)` → uuid; `undefined` — сигнал не исполнен, `warn` без данных, на `press` — `answer`.
3. Беседа `peer` в памяти или поднята из `store.load(peer)` (схема 3.1, мусор — заново); сессия сервера и исполнитель — как `DialogChannel.person` (`dialog-channel.ts:62-87`): `CallerSource` с `subjectId` = uuid, канал следа — `app.channel`.
4. uuid сигнала ≠ `snapshot.person` — сигнал не исполнен, `warn` без данных, снимок не трогается (чужой не сбрасывает чужую беседу; в личном чате такого не бывает — это страж на будущее).
5. `conversation.receive(signal)`; затем `store.save(peer, conversation.snapshot())`. Дефект беседы — `error('chat-ui', CONVERSATION_TEXTS.defect, { messenger, kind, name })` без `message` броска и без данных, `receive` узла не отклоняется.
6. Бесед в памяти больше `limit` — выгружается давнее всех нетронутая: дождаться её очереди, сохранить снимок, `close()`. Следующий её сигнал поднимает её из хранилища (это тоже «восстановление» — новая эпоха ссылок).

Лог узла и беседы (`ServerContext['logger']`, источник `'chat-ui'`, тексты `CONVERSATION_TEXTS` в `conversation.const.ts`): в `meta` только `messenger` (`capabilities.name`), вид сигнала, причина, операция, имя ошибки. **Нет** `peer`, `sender`, uuid, id сигнала, текста, ссылок, подписей, входа, `handle`, `press` (ERR-07, D-UI-39, гайд §7).

### 10. Раскладка и входы

```
packages/chat-ui/src/conversation/
  conversation.types.ts      сигналы, вложение, спеки, LiveScreenJson, DraftJson, ConversationSnapshot, RefEntry, RefTarget, Layout, ShownScreen
  conversation.const.ts      MAX_SEEN, MAX_SIGNAL_ID, MAX_SIGNAL_TEXT, MAX_REFS, MAX_REF_LENGTH, REF_EPOCH_LENGTH, NUMBERED_PAGE, CONVERSATION_TEXTS
  seen-signals.ts            SeenSignals
  ref-table.ts               RefTable
  ref-epochs.ts              эпоха по умолчанию (crypto.getRandomValues → 5 знаков base36)
  screen-fingerprint.ts      ScreenFingerprint
  conversation-snapshot.ts   ConversationSnapshotSchema
  conversation-store.types.ts ConversationStore
  memory-conversation-store.ts MemoryConversationStore
  input-draft.ts             InputDraft (данные)
  option-layout.ts           OptionLayout
  conversation-replies.ts    ConversationReplies — показ этой фазы (решение 8)
  conversation.ts            Conversation
  conversations.ts           Conversations
  + тесты рядом
packages/chat-ui/src/dialog/
  reply-messenger.ts         ReplyMessenger (шаг E, внутренний)
  ref-table.ts, input-draft.ts (+ тесты)  — удаляются (шаг E; тесты уехали раньше)
packages/core/src/
  runtime/screen-runtime.const.ts  MAX_REVISION
  server/render-contexts.ts        RenderContexts (+ тест)
```

- Экспорты — прямо из файлов в `src/index.ts`; `index.ts` в `conversation/` не заводится (как в Ф2). Новый каталог зону сканера получает сам (`checks/core-import-scanner.ts:199-236`).
- Тесты `src/` берут подставной мессенджер относительным путём `../../testing`, помощники ядра — из `dmg-ui/testing/fixtures` (`RuntimeKit`, `T0`, `oplogRecords`, `testRenderContext`), учебное приложение — `dmg-core/testing/example`, как `dialog.test.ts:1-21`.
- **`dmg-ui/chat-ui`**, значения: прежние 15 + `Conversations`, `MemoryConversationStore`, `ConversationSnapshotSchema` = **18**. Типы: `ConversationSignal`, `SignalHead`, `Attachment`, `AttachmentKind`, `ConversationsSpec`, `ConversationStore`, `ConversationSnapshot`, `LiveScreenJson`, `DraftJson`, `RefEntry`. Внутренние: `Conversation`, `RefTable`, `SeenSignals`, `InputDraft`, `OptionLayout`, `ScreenFingerprint`, `ConversationReplies`, константы.
- **`dmg-ui`**: тип `Place` (состав значений прежний — `checks/package-manifest.test.ts:36-56` не меняется).
- **`dmg-ui/server`**: значение `RenderContexts`, тип `PersonPlaces`.
- **`dmg-ui/chat-ui/testing`** — без изменений (4).

## Шаги

Коммит — на каждый шаг с зелёным `bun run check`; red-тесты входят в коммит шага, который их закрывает, поэтому `dmg-test-designer` вызывается четыре раза. Каждый автор — `general-purpose` с выжимкой правил (раздел «Правила») и этим брифом. Если C1 и C2 окажутся малы, orchestrator вправе слить их в один шаг (red — одной порцией A2+A3).

1. **A1 — `dmg-test-designer`: red-тесты ядра** (раздел «Red-тесты», п. 1–2). Готово, когда красные именно они.
2. **B — автор: ядро.** `MAX_REVISION`, `Place`, `PersonPlaces`, `RenderContexts`, экспорты, D-UI-41, D-UI-42, удаление DEBT-UI-3, гайд §2–3. В `chat-ui` не трогать ничего. Объём: ~80 строк кода. Готово при зелёном `check`; коммит.
3. **A2 — `dmg-test-designer`: red-тесты данных беседы** (п. 3–7): `git mv packages/chat-ui/src/dialog/ref-table.test.ts packages/chat-ui/src/conversation/ref-table.test.ts` и переписать на данные, плюс новые.
4. **C1 — автор: данные беседы.** `conversation.types.ts`, `conversation.const.ts`, `seen-signals.ts`, `ref-table.ts`, `ref-epochs.ts`, `screen-fingerprint.ts`, `conversation-snapshot.ts`, `conversation-store.types.ts`, `memory-conversation-store.ts`; D-UI-44, D-UI-45 (первая половина — схема и хранилище). `src/index.ts` не трогать. Объём: ~350 строк. Старый `dialog/ref-table.ts` остаётся (его держит `Dialog`). Коммит.
5. **A3 — `dmg-test-designer`: red-тесты беседы и узла** (п. 8–9) и правка `checks/package-manifest.chat-ui.test.ts` (п. 12, состав 18).
6. **C2 — автор: беседа и узел бесед.** `conversation-replies.ts` (показ, решение 8), `conversation.ts` (очередь, сигналы без черновика, нажатие по записи, перенос `settle`/`local`, проактивный показ, восстановление с отпечатком и переносом), `conversations.ts` (личность, хранилище, предел бесед, лог); экспорты; D-UI-43, D-UI-45 (вторая половина), D-UI-46. Черновика в этом шаге нет: действие с полями и свободный текст на экране дают «Выберите вариант.» (временно, тестами не закрепляется — шаг D это меняет). Поэтому тесты A3 строятся на действиях без полей: локальный набор Def по образцу `dialog-steps.test.ts:23-130` и учебный пример («Выполнить», «К списку» карточки). Объём: ~500 строк, из них ~250 переезжают из `dialog.ts`. Коммит; `bun run smoke git+file://$PWD#<sha>` — `smoke: ok`.
7. **A4 — `dmg-test-designer`: red-тесты сбора входа** (п. 10–11): `git mv packages/chat-ui/src/dialog/input-draft.test.ts packages/chat-ui/src/conversation/input-draft.test.ts` и переписать на данные, плюс новые.
8. **D — автор: сбор входа.** `input-draft.ts`, `option-layout.ts`, черновик в `Conversation` (свободный текст основному действию, шаги, номер, листание, отмена, отвергнутый вход), раскладка вариантов экрана; D-UI-47. Объём: ~300 строк. Коммит.
9. **E — автор: фасад диалога.** `Dialog` и `DialogChannel` — над `Conversation` (решение 7), `ReplyMessenger`, `DialogIdentity` через `RenderContexts`, `DialogDelivery` ждёт `notify`; удалить `dialog/ref-table.ts`, `dialog/input-draft.ts` и лишнее из `dialog.types.ts`; D-UI-48; `debt.md` (DEBT-UI-10, DEBT-UI-16); README, `llms.txt`, гайд §2, §4, §7, §10. Red-тестов нет: сверка — неизменённые тесты диалога, сторис и приёмка. Объём: ~150 строк, минус ~350. Коммит; `smoke: ok`.
10. **F — `dmg-security-auditor`:** беседа, снимок, хранилище, личность, отсев, лог, текст отвергнутого входа, ссылки без повтора.
11. **G — `dmg-reviewer`:** формы совпадают с брифом; тесты диалога, сторис и приёмки не тронуты (`git diff 8a6a846 -- …` пуст, кроме удалённых `ref-table.test.ts`/`input-draft.test.ts`); в логе нет данных; слов мессенджеров и трека нет; каждый предел покрыт тестом. Затем правки и коммит.

## Red-тесты (для `dmg-test-designer`)

**A1 — ядро**

1. `packages/core/src/runtime/screen-runtime.test.ts` (рядом с `:345-372`):
   - «ревизия снимка на пределе — восстановлен, ревизия предел + 1»;
   - «ревизия снимка сверх предела — отказ malformed, UC не вызван» (`2 ** 31`; прежний цикл `1e300, -1, 1.5, undefined` остаётся).
2. `packages/core/src/server/render-contexts.test.ts` (новый; вызывающие — `ExampleApp` из `dmg-core/testing/example` или заглушка `RecipientCallers`):
   - «место — из порта личности, признаки — из вызывающего»;
   - «порт места получает uuid и след сигнала»;
   - «заместитель с readOnly — delegate и readOnly, место — того, кто работает»;
   - «вызывающий не разрешился — признаков нет, место есть»;
   - «два человека — два места».
   Плюс `checks/package-manifest.test.ts:83-91`: `'RenderContexts'` в списке `arrayContaining` входа `dmg-ui/server`.

**A2 — данные беседы**

3. `src/conversation/ref-table.test.ts` (переехал из `dialog/ref-table.test.ts`):
   - «ссылка → цель действия с ревизией; ссылки разные» и «неизвестная ссылка — цели нет» (прежние сценарии на записях-данных);
   - «ссылка — только [a-z0-9] и не длиннее 16: эпоха и счётчик в base36»;
   - «предел: сверх 256 записей вытесняется самая старая, её ссылка — цели нет»;
   - «после вытеснения ссылки не повторяются» (1000 выдач при пределе 256 — все разные);
   - «круг JSON таблицы — те же цели»;
   - «таблица из снимка с новой эпохой не повторяет ни одной прежней ссылки — и выданных после снимка» (выдать k, снять снимок, выдать ещё m, поднять из раннего снимка, выдать m — пересечения нет);
   - «rebase переносит записи экрана с ревизией R на R + 1; записи других ревизий и экранов не трогает».
4. `src/conversation/seen-signals.test.ts`:
   - «повтор id — отсеян»;
   - «предел: после 128 новых самый старый id снова принимается»;
   - «круг JSON — тот же отсев».
5. `src/conversation/conversation-snapshot.test.ts`:
   - «снимок со всеми частями проходит схему и круг JSON без изменений»;
   - `test.each` мусора — «не по схеме, без броска»: строка, `null`, массив, `version: 2`, ссылка `R1` (заглавная), ссылка длиннее 16, запись неизвестного вида, ссылок 257, `seen` 129, id в `seen` длиннее 256, отрицательный номер;
   - «instance схемой не проверяется: мусор в нём проходит схему — его отвергает ядро».
6. `src/conversation/memory-conversation-store.test.ts`:
   - «save → load — равный снимок, другой объект»;
   - «нет снимка — undefined»;
   - «put кладёт сырое значение как есть»;
   - «собеседники раздельны».
7. `src/conversation/screen-fingerprint.test.ts`:
   - «тот же вид — тот же отпечаток»;
   - «другой текст, подпись, набор вариантов или цель варианта с той же подписью — другой отпечаток»;
   - «ссылки и заметка перед видом в отпечаток не входят».

**A3 — беседа и узел** (локальные Def без полей на `RuntimeKit` для очереди; учебный пример на `UiServer` для перезапуска; мессенджер — `MemoryMessenger.editing()`, где не сказано иное)

8. `src/conversation/conversation.test.ts`:
   - «вход приложения — экран сообщением через порт, варианты — ссылки таблицы»;
   - «неизвестный вход — заметка, не бросок»;
   - «нажатие — действие исполнено и ровно один ответ на нажатие»;
   - «неизвестная ссылка — «Такого варианта нет»»;
   - «ссылка закрытого экрана — «Экран уже закрыт», ядро не вызвано»;
   - «устаревшая ссылка действия — вид с пометкой «Экран обновился», UC не вызван»;
   - «устаревшая ссылка локального действия — та же пометка, состояние не изменилось»;
   - «сигналы одной беседы строго по одному: второе нажатие ждёт UC первого» (`StubUcPort.hold`);
   - «повтор сигнала по id — действие одно, второго ответа и сообщения нет»;
   - «перечитывание по событию — сообщение по инициативе», и на `windowed` после окна — `undelivered(window)` и `warn` без данных;
   - «вложение — заметка, до действия не доходит»;
   - «отмена без черновика — живой экран снова»;
   - «пустое сообщение в порт не уходит»;
   - «сборка: options.max < 3 или options.ref < 16 — бросок».
9. `src/conversation/conversations.test.ts` (учебный пример, `UiServer`, общий `MemoryConversationStore`; «перезапуск» — новый `Conversations` и новый `MemoryMessenger` на том же хранилище):
   - «круг «сохранить — перезапуск — восстановить»: тот же экран и состояние»;
   - «после перезапуска нажатие на прежнем экране, вид не изменился, — действие исполнено сразу» (карточка «Хлеб», «Выполнить», в логе операций `completeTask`);
   - «после перезапуска вид изменился — экран обновлён с пометкой «Экран обновился», UC не вызван» (задачу меняют мимо беседы до перезапуска);
   - «ссылки после перезапуска не совпадают ни с одной выданной до него» (по журналам двух мессенджеров);
   - «повтор сигнала после перезапуска отсеян — id в снимке»;
   - «мусор в хранилище — новая беседа, warn без данных, без броска»;
   - «экран снимка не восстановлен — заметка и вход start; нажатие прежней ссылки не исполнено»;
   - «отправитель без личности — сигнал не исполнен, на нажатие ответ, warn без данных»;
   - «личность сигнала не владелец беседы — сигнал не исполнен, снимок не тронут»;
   - «id сигнала длиннее 256 и текст длиннее предела — отвергнуты без броска»;
   - «предел бесед в памяти: давняя выгружена, её следующий сигнал поднимает её из хранилища»;
   - «беседы разных собеседников не ждут друг друга»;
   - «в лог не идут данные собеседника» — уникальные метки в `peer`, `sender`, id сигнала, тексте, подписях и ссылках не встречаются в `JSON.stringify(logger.records)` (сценарий с отвергнутым сигналом, мусором в хранилище и недоставкой);
   - «settled дожидается проактивного показа без таймеров».

**A4 — сбор входа**

10. `src/conversation/input-draft.test.ts` (переехал из `dialog/input-draft.test.ts`, пять сценариев — на данные) и новые:
    - «круг JSON черновика посреди шагов — то же текущее поле и ответы»;
    - «выбор номером: «2» — второй вариант; подпись «2» важнее номера»;
    - «номер вне списка — false, поле ждёт»;
    - «страница сбрасывается при переходе к следующему полю».
11. `src/conversation/option-layout.test.ts`: «всё влезло — all»; «сверх лимита — pages с «Ещё», size = max − service − 1»; «поле с «Пропустить» на трёх вариантах — numbers по 10»; «вариантам экрана номера не даются»; «на каждой странице вариантов не больше max».
12. `src/conversation/conversation-input.test.ts`:
    - «варианты поля сверх лимита — листание «Ещё» по кругу на windowed, каждое сообщение ≤ 3 вариантов»;
    - «выбор номером на windowed — «2» заполняет поле вторым вариантом»;
    - «варианты экрана сверх лимита — листание; MessageFit ничего не отбрасывает (нет error в логе)»;
    - «отмена посреди шагов — черновик сброшен, «Ввод отменён», ссылка прежнего шага — «Действие сейчас недоступно»»;
    - «черновик переживает перезапуск: следующее поле, вход собран один раз»;
    - «вложение при ожидании поля — заметка, поле ждёт»;
    - «текст отвергнутого входа — только в беседе автора: в журнале мессенджера своего собеседника, не в логе».
    Шаги, выбор по нажатию и подписи, «Пропустить», повтор по `rejected`, свободный текст основному действию уже проверяют тесты диалога через фасад (`dialog.test.ts`, `dialog-steps.test.ts`) — здесь не дублировать (TST-08).
13. `checks/package-manifest.chat-ui.test.ts` (в A3): `CHAT_UI` — 18 значений, название теста — по составу («… беседа, узел бесед, хранилище в памяти и схема снимка»).

## Было → станет

| Было | Станет |
|---|---|
| `Dialog` держит всё: очередь нет, сигналы без id, `RefTable` с объектами, `InputDraft` с `Map`/`Set` (`dialog.ts:29-43`) | `Conversation` (одна беседа) + `Conversations` (узел); `Dialog` — фасад (решение 7) |
| сигналы — методы `start`/`say`/`press` (`dialog.ts:58-104`) | `ConversationSignal`: `enter`, `text`, `press`, `attachment`, `cancel` с `id`, `peer`, `sender` |
| очереди нет: сигналы сериализует вызывающий (`dialog.ts:36-38`) | очередь на беседу; беседы независимы |
| отсева повтора сигналов нет | `SeenSignals`, 128 id в снимке |
| ссылка `r${n}`, без предела, цель — `ScreenInstance` (`ref-table.ts:16-21`, `dialog.types.ts:70-104`) | `RefEntry` — данные; ссылка — эпоха + base36, ≤ 16 знаков; 256 записей, вытеснение старейших |
| снимок — только экземпляр ядра (`Dialog.suspend`, `dialog.ts:107-109`) | `ConversationSnapshot` по схеме: экран, отпечаток, `handles`, черновик, ссылки, `seen`, владелец; `ConversationStore` + `MemoryConversationStore` |
| после `resume` старые ссылки — `stale` (`screen-instance.ts:73`) | вид совпал — ссылки перенесены, действие исполняется; изменился — пометка |
| черновик в памяти, ссылки шага по идентичности объекта (`dialog.ts:145-150`) | `DraftJson` в снимке, ссылки шага по номеру черновика и полю |
| вариантов сверх лимита не бывает (реплика — строка) | `OptionLayout`: листание «Ещё», выбор номером |
| отмены нет | сигнал `cancel` сбрасывает черновик |
| реплики `DialogReply` (DEBT-UI-16) | беседа шлёт `Message` в `LimitedMessenger`; `DialogReply` — только у фасада |
| место — константа канала (`dialog-channel.const.ts:13-16`), `RenderContext` собирает канал (`dialog-identity.ts:35-46`) | `Place`, `PersonPlaces`, `RenderContexts` ядра |
| `restore` принимает ревизию до `MAX_SAFE_INTEGER` (DEBT-UI-3) | до `2 ** 31 − 1` |
| `dmg-ui/chat-ui` — 15 значений | 18 |

## Сохраняемое поведение

- **Фасад `Dialog`:** тексты `DIALOG_TEXTS` (`dialog-replies.ts:13-27`) и порядок реплик; одна реплика на `stayed` и локальное действие без дубля от `onChange` (`dialog.ts:383-395`); проактивная реплика только на `refreshed`; `start` с неизвестным входом — бросок; `suspend` без экрана — бросок; `resume` мусора — вход `start`; `unavailable: unknown` — бросок; `exited` — текст выхода и вход `start`; `refused` — «Повторить» открывает тот же адрес; ссылки шага и «Пропустить» привязаны к полю.
- **Тесты без правок:** `dialog.test.ts` (12), `dialog-steps.test.ts` (4), `dialog-resume.test.ts` (4), `dialog-delivery.test.ts` (4), `dialog-graph-provider.test.ts` (3), `testing/dialog-story.test.ts` (1), `acceptance/channels-story.test.ts` (4), `testing/example/*.test.ts`. 14 снимков — байт в байт.
- **Единственное отличие фасада от прежнего диалога:** ссылка локального действия, выданная до перечитывания, даёт пометку «Экран обновился», а не исполняется (2.5 п. 3). Тесты диалога, сторис и приёмка этот случай не закрепляют (нажимают свежие ссылки) — проверено чтением `dialog.test.ts:202-313`.
- **`DialogDelivery`:** отсев по `notification + recipient + eventId`, ключ — после доставки, бросок не ставит отсев (`dialog-delivery.ts:13-27`).
- **Тесты, закрепляющие состав:** `checks/package-manifest.chat-ui.test.ts` (правится в A3: 18), `checks/package-manifest.test.ts:36-56` (корень `dmg-ui` — значения прежние), `:83-91` (`dmg-ui/server`, `arrayContaining` — дополняется в A1), `checks/package-manifest.testing.test.ts` (не трогать), `scripts/consumer-smoke.sh` (печатает число экспортов). Перечислений ошибок и событий в составе модуля нет.

## Внешние зависимости

- `dmg-core` (корень): `Trace`, `TraceJson`, `Identified`, `Result`/`ok`/`err`.
- `dmg-ui`: `ScreenRuntime`, `ScreenInstance`, `AddressCodec`, `InstanceView`, `InstanceJson`, `ActionOutcome`, `LocalOutcome`, `ActionField`, `RenderContext`, `Place` (новый), `AnyUiAppDef`, `CodeLoaders`, `UiObserver`.
- `dmg-ui/server`: `UiServer`, `CallerSource`, `RecipientCallers`, `ServerContext`, `RenderContexts` и `PersonPlaces` (новые).
- Внутри `chat-ui`: `LimitedMessenger`, `MessengerPort`, `Message`, `TextBuilder`, `PlainText`, `DialogReplies`, `DialogViews`, `DialogTraces`.
- `valibot`; глобальные `crypto.getRandomValues`, `crypto.subtle`, `TextEncoder`.
- В тестах: `MemoryMessenger` (`../../testing`), `MemoryLogger`, `AwaitingBus`, `testUuid`, `useTempDir` (`dmg-core/testing`), `ExampleApp` (`dmg-core/testing/example`), `RuntimeKit`, `T0`, `oplogRecords`, `testRenderContext` (`dmg-ui/testing/fixtures`).
- Новых зависимостей и направлений нет.

## Решения пакета и документы

`docs/decisions.md`: D-UI-41 — в раздел «Наблюдение, след, контекст» (рядом с D-UI-27), D-UI-42 — в «Исполнитель и контракт канала» (рядом с D-UI-21), D-UI-43…48 — в «Мессенджеры». Записи ложатся в коммите, где код на них ссылается (`RuleCatalog`).

- **D-UI-41. Место личности — порт и сборка контекста рендера.** `Place` — язык и часовой пояс; `ActionContext` — его псевдоним. Порт `PersonPlaces.place(uuid, trace)` даёт место человека, `RenderContexts.of(uuid, trace)` собирает `RenderContext` из места и `RenderFlags` вызывающего; вызывающий не разрешился — признаков нет. Место — того, кто работает (личность транспорта), а не замещаемого. *Почему:* место — свойство человека, а не канала; сборку контекста каналы повторяли. *Отвергнуто:* место в итоге `RecipientCallers.resolve` — `Caller` принадлежит платформе, контракт ломается; константа на канал.
- **D-UI-42. Предел ревизии снимка.** `ScreenRuntime.restore` отвергает ревизию больше `2³¹ − 1` отказом `malformed`, как ревизию не целую `≥ 0` (дополняет D-UI-21): ревизия + 1 остаётся безопасным целым, `stale` не замерзает.
- **D-UI-43. Беседа: сигналы, очередь, отсев.** Сигнал беседы — данные мессенджера: `enter` (вход и место под параметр), `text`, `press` (ссылка и id нажатия), `attachment` (место: вид и непрозрачный идентификатор, до действия не доводится), `cancel`; у каждого `id`, `peer`, `sender`. Сигналы и проактивные показы одной беседы идут по одному; беседы независимы. Повтор `id` отсеивается, в снимке — 128 последних id; id длиннее 256 и текст длиннее 64 Ки — отказ с `warn` без данных. На каждое нажатие — один `answer`. Личность — только `people(sender)` транспорта; чужая личность беседу не трогает.
- **D-UI-44. Таблица ссылок — данные; ссылка не повторяется.** Запись — вид цели, номер экрана или черновика беседы, ревизия, имя действия, поле шага, подпись; ссылка — эпоха воплощения (5 знаков) и счётчик в base36, `[a-z0-9]`, до 16 знаков. Эпоха новая при создании беседы и при каждом восстановлении, поэтому ссылка не повторяется ни после восстановления, ни после вытеснения, ни при потерянной записи снимка. Предел — 256 записей, вытесняются старейшие. *Отвергнуто:* счётчик в снимке (повтор при потерянной записи), запись снимка до показа (две записи на сигнал), резерв блоками.
- **D-UI-45. Снимок беседы и хранилище.** `ConversationSnapshot` — JSON по схеме `ConversationSnapshotSchema` (версия, владелец, номера, ссылки, `seen`, живой экран с отпечатком и `handles`, черновик); снимок экземпляра внутри проверяет ядро. Снимок не по схеме не принимается целиком: беседа заново, `warn` без данных. Порт `ConversationStore` (`load`/`save` по `peer`, одно хранилище на приложение мессенджера, доверенное); `MemoryConversationStore` хранит строку JSON.
- **D-UI-46. Нажатие после перезапуска — по отпечатку показанного вида.** Беседа хранит SHA-256 показанного вида (текст без заметки, варианты с видом и именем цели, без ссылок). После восстановления экземпляра отпечаток совпал — ссылки экрана переносятся на ревизию + 1 и нажатие исполняется; не совпал — нажатие встречает `stale` (у локального действия — та же проверка беседы), экран показывается с пометкой. Ядро не меняется. *Отвергнуто:* сравнение данных и состояния экземпляра — меняющееся скрытое поле дало бы ложную пометку; правка ядра (`restore` без роста ревизии) — ядру нужно было бы знать прежние данные.
- **D-UI-47. Сбор входа по шагам.** Черновик — данные в снимке; ссылки шага — номер черновика и поле. Свободный текст — текущему полю или первому полю основного действия. Вариант — нажатием, подписью или номером `1…n`. Сверх лимита мессенджера — листание кнопкой «Ещё» по кругу, а у поля, где на странице не остаётся двух вариантов, — номера в тексте; варианты экрана листаются, номеров не получают. `cancel` сбрасывает черновик. Форма целиком — место в возможностях, не реализуется.
- **D-UI-48. Учебный диалог — фасад над беседой.** `Dialog` сохраняет облик (`replies`, `inbox`, `start`, `say`, `press`, `suspend`, `resume`, `notify`), а работу отдаёт `Conversation` через внутренний мессенджер реплик; `notify` — `async`. Политики исходов живут в беседе, тесты диалога, сквозная сторис и приёмка — её сверка. Фасад временный (DEBT-UI-16).

`debt.md` (номер не выдаётся, «Последний выданный ID: DEBT-UI-17» прежний):
- **B:** удалить DEBT-UI-3.
- **E:** DEBT-UI-10 сузить: «Место» — `dialog-delivery.ts` и `page-inbox.ts` (множества `seen`), «Суть» — без таблицы ссылок, «Погашает» — уведомления беседы `chat-ui` (диалог) и `web-ui` (страничный).
- **E:** DEBT-UI-16 переписать: «учебный диалог — фасад над беседой с репликами `DialogReply`», «Место» — `dialog/dialog.ts`, `dialog/reply-messenger.ts`; «Суть» — сторис, приёмка и тесты диалога идут через фасад, а не через подставные мессенджеры; «Погашает» — перевод сторис, приёмки и тестов политик на беседу с подставными мессенджерами и уведомления беседы.
- DEBT-UI-17 не трогать: его триггер — сценарии беседы на двух подставных мессенджерах в сторис (фаза политик).

Остальные документы:
- `docs/guides/channel-package.md`: §2 п. 3 — место личности (`PersonPlaces`, `RenderContexts`); §3 п. 4 — контекст через `RenderContexts`; §2 п. 4 и §4 — образец хранения и политик теперь беседа (`conversation/conversation.ts`), диалог — фасад; §7 — личность только из `sender`/транспорта, снимок доверенный, текст отвергнутого входа только автору; §10 — пределы беседы (ссылки 256, отсев 128, бесед в памяти); пример кода §3 — без изменений.
- `README.md`, `llms.txt` — состав `dmg-ui/chat-ui` (+ беседа, узел бесед, хранилище в памяти, схема снимка), `dmg-ui/server` (+ `RenderContexts`).
- Шапка `packages/chat-ui/src/index.ts`.
- `docs/reference/rules.md` не затронут: правил графа и проверок репо не прибавилось.

## Открытые вопросы

### Стратегические (форма публичного контракта и поведение)

Статус: С1–С4 решены Нурболатом 2026-11-17 в терминале — везде вариант A (вопросы сначала ушли в herald, по его просьбе сняты и заданы в сессии).

- **С1. Как сравнивать вид после перезапуска и нужна ли правка ядра.**
  - **A (рекомендую): отпечаток показанного вида в снимке беседы** — текст тела без заметки и варианты (вид, имя, подпись) без ссылок, SHA-256. Буквально «вид совпал с показанным»; ядро не правится; правка формулировок после выкатки даст разовую пометку «Экран обновился» — безвредно.
  - **B: отпечаток `InstanceView`** (данные, состояние, доступность и поля действий). Не зависит от представления; но скрытое от человека поле (время обновления) даёт ложную пометку, а изменение представления — ложное «совпало».
  - **C: правка ядра** — `restore` принимает ожидаемый отпечаток данных и не растит ревизию при совпадении. Ядру нужно хранить или считать прежние данные; контракт исполнителя растёт ради одного канала.
- **С2. Место личности в ядре.**
  - **A (рекомендую): тип `Place`, порт `PersonPlaces`, класс `RenderContexts` в `dmg-ui/server`.** Аддитивно; сборка контекста — в одном месте для всех каналов; страничный канал не трогаем.
  - **B: место в итоге резолвера вызывающего** (`RecipientCallers`/`CallerSource` возвращают и место). Один порт вместо двух, но ломает контракт, а `Caller` — тип платформы.
  - **C: ядро не трогать** — порт места только в `chat-ui`; пункт «место личности» ФР-17 закрыть записью «ядру не нужно». Дёшево, но каналы и дальше повторяют сборку контекста.
- **С3. Судьба учебного `Dialog` в этой фазе.**
  - **A (рекомендую): фасад над беседой** (решение 7). Тесты диалога, сторис, приёмка и 14 снимков — без правок и становятся сверкой; логика не дублируется; DEBT-UI-16 сужается и гасится, когда тесты переедут на подставные мессенджеры (политики и уведомления). Цена: шаг E и временный `ReplyMessenger`.
  - **B: рядом и нетронут** до фазы уведомлений: у беседы своя копия политик исходов и свои тесты тех же сценариев — дубли кода и тестов три фазы (TST-08).
  - **C: удалить сейчас**, тесты диалога, сторис и приёмку переписать на беседу с `MemoryMessenger`. Объём фазы растёт на ~40 тестов, и фаза политик перепишет их ещё раз под новый показ.
- **С4. Как ссылке не повториться** (риск плана «повтор короткой ссылки исполнил бы чужое действие»).
  - **A (рекомендую): эпоха на воплощение + счётчик в памяти.** Одна запись снимка на сигнал; закрывает и восстановление, и вытеснение, и потерянную запись снимка.
  - **B: счётчик в снимке и запись снимка до показа** новых ссылок. Две записи на сигнал; сбой записи — показа нет.
  - **C: счётчик в снимке, резерв блоками** (снимок хранит верхнюю границу блока). Одна запись на блок, но сложнее и требует той же дисциплины записи до показа.

### Тактические — приняты по рекомендации (orchestrator, 2026-11-17)

- **Т1.** Пределы: ссылок 256, `seen` 128, id сигнала 256, текст 64 Ки, бесед в памяти 1000, эпоха 5 знаков, ссылка ≤ 16, ревизия `2³¹ − 1`.
- **Т2.** Ключ беседы и хранилища — `peer`; одно хранилище на приложение мессенджера.
- **Т3.** Снимок не по схеме — отвергается целиком (без частичного принятия).
- **Т4.** Восстановление — лениво, на первом сигнале; проактивных показов до него нет (риск — фазе уведомлений).
- **Т5.** Предел бесед в памяти делается в этой фазе: без выгрузки подписки живых экранов не снимаются (`dialog-channel.ts:22-26`).
- **Т6.** Страничный канал (`PagePlace`, `DEFAULT_PLACE`) не трогаем: учебный, образец для `web-ui`.
- **Т7.** Раскладка вариантов экрана сверх лимита — в этой фазе вместе с вариантами поля (один механизм); иначе на `windowed` `MessageFit` отбросит действия списка с `error`.
- **Т8.** Ответ на нажатие — после обработки, без текста; повтор сигнала — без ответа.
- **Т9.** Снимок пишется один раз — после обработки сигнала; сбой между исполнением и записью повторит сигнал после перезапуска (at-least-once). Риск записан ниже.
- **Т10.** Сбой хранилища — `error` без данных, беседа работает в памяти.
- **Т11.** Отправитель без личности и чужая личность — сигнал не исполняется молча для собеседника (только `warn` и `answer`); гостевой вход — дело проекта (веха школы).
- **Т12.** Тексты: «Ввод отменён.», «Вложения здесь не принимаются.», «Такого входа нет.», «Ещё»; прежние — из `DIALOG_TEXTS`.
- **Т13.** `id` сигнала фасада — счётчик; `requestId` следа — по-прежнему `requestIds` (не из id сигнала).
- **Т14.** Фасаду нужен логгер `LimitedMessenger`/беседы: в `DialogSpec` поля нет — фасад передаёт внутренний пустой логгер-константу в `dialog/` (только учебный фасад; в узле бесед логгер обязателен).

## Правила (ID)

- ARC-08 — только публичные входы, относительные пути внутри пакета; ARC-09 — без `process.env`.
- ERR-01 — внешний ввод (сигнал, снимок, хранилище, недоставка) не бросает; ERR-06 — `never` в разборе исходов и видов сигнала; ERR-07 — `warn`/`error` без данных собеседника.
- CODE-02 — TS `private`; CODE-04 — `D-UI-N` одна, в шапке юнита; JSDoc до 6 строк, длиннее — `@see` на тест.
- TST-04 — без таймеров (`settled()` вместо опроса; часы `windowed` — от теста); TST-08 — тесты переезжают (`git mv`), сценарии, которые проверяет фасад, в тестах беседы не дублируются.
- Проверки репо: `ChannelWordScanner` (ядро и `chatUi`), `TrackReferenceScanner`, `CoreImportScanner` (зоны `core/src`, `core/src/server`, `chat-ui/src`), `PackageDirections`, `RuleCatalog`, `DocsLinkChecker`.

## Расхождения spec и плана с кодом

1. **План, задачи фазы:** три авторские задачи (ядро; беседа; сбор входа), а бриф даёт пять авторских шагов (B, C1, C2, D, E). C1/C2 — дробление «беседы» по объёму; E — фасад диалога (С3) — новая задача плана, если принят вариант A.
2. **Spec ФР-3 / критерий 5** («нажатие исполняется, если вид не изменился») против контракта ядра: `restore` растит ревизию (`screen-instance.ts:73`, тест `screen-runtime.test.ts:345-358`), и прежние ссылки по ядру всегда `stale`. Без механизма беседы (решение 4) требование невыполнимо; правки ядра оно не требует (С1).
3. **Spec ФР-17 «место личности (язык, зона)»** не говорит, чего не хватает ядру. В коде: места человека нет, есть константы каналов (`dialog-channel.const.ts:13-16`, `page-host.ts:21`) и два одинаковых типа (`DialogPlace`, `PagePlace`). Бриф решает С2.
4. **DEBT-UI-10** (`debt.md:63-66`) объединяет таблицу ссылок диалога и множества `seen` уведомлений диалога и страницы; фаза гасит только таблицу ссылок, запись сужается (уведомления — их фаза, страница — `web-ui`). Триггер DEBT-UI-3 (`debt.md:31`, «первое хранение снимков вне памяти») план закрывает раньше — по сути верно: снимок беседы хранится портом.
5. **DEBT-UI-16** (`debt.md:88-91`, «погашает — беседа») в этой фазе только сужается (С3 = A): полностью гаснет с переездом сторис, приёмки и тестов политик (фазы политик и уведомлений). Критерий 11 spec («сценарии переехавших тестов сверены списком») для тестов диалога закрывается здесь сверкой через фасад, а не переездом.
6. **Roadmap §2 п. 3** («варианты сверх лимита раскладывает общая часть») шире ФР-7 (только сбор входа): варианты экрана на `windowed` тоже не помещаются. Бриф делает оба (Т7).
7. **«Повтор входящего сигнала отсеивается по идентификатору»** — у сигналов диалога id нет (`dialog.ts:58-104`): фасад даёт счётчик.
8. **«Беседа — один живой экран, черновик входа, таблица ссылок, путь переходов, очередь сигналов»** (ФР-3): путь — фаза политик (по плану), здесь его нет и в снимке под него места не резервируется — поле добавится необязательным.
9. **«Текст отвергнутого входа видит только автор значения» (НФТ)** — в беседе один собеседник, текст уходит только ему; в групповом чате это нарушилось бы — диалог только в личном чате (фаза Telegram), чужая личность у беседы не исполняется (9, п. 4).

## Риски для следующих фаз (что может потребовать менять форму)

- **Политики показа:**
  - `ConversationReplies` заменяется реестром представлений; `ConversationsSpec.views: DialogViews` сменится новым реестром — правка спеки узла (контракт не заморожен, D-UI-5);
  - отпечаток должен считаться от того, что показывает новое представление; формула `ShownScreen` переписывается вместе с ним — снимки бесед после выкатки дадут разовую пометку;
  - правка на месте берёт `handles` живого экрана из снимка; «Назад» — новый вид сигнала `back` и необязательное поле пути в снимке (`version` прежняя, поле необязательное);
  - фасад диалога переживёт смену показа (`ReplyMessenger` без правки: `update` — новая реплика), но «В начало» и «Назад» поменяют подписи вариантов — тесты диалога проверяют подписи через `contain`/`arrayContaining`, снимки идут через `DialogRenderer` и не меняются.
- **Уведомления:** `Conversation.link` — основа ссылок уведомления; беседа без проактивных показов до первого сигнала после перезапуска (Т4); экран после уведомления — новым сообщением, `handles` уже есть; `DialogDelivery.seen` гасится там же.
- **Сообщество:** сигналы сообщества — не `ConversationSignal` (у них нет беседы): свой вход у узла приложения, не в этом объединении.
- **Telegram:**
  - `update_id` — `id` сигнала, `callback_query.id` — `press.press`; личный чат — `peer`, пользователь — `sender`;
  - язык из апдейта (`language_code`) порт места сейчас не получает: если нужен, — необязательное поле сигнала и аргумент `PersonPlaces.place` (аддитивно);
  - `options.ref` 64 байта ≥ 16 знаков ASCII — с запасом;
  - at-least-once после сбоя записи снимка (Т9): повтор апдейта после перезапуска исполнит действие второй раз, если снимок не сохранился; защита — отсев повтора запроса платформы по `requestId`, если выводить его из id сигнала (сейчас нет, Т13).
- **Точки входа:** `enter.param` пока никуда не идёт: у `EntrySpec` фиксированный адрес — понадобится форма «параметр входа → параметры адреса» в ядре или в манифесте точки входа.
- **Веха школы:** перенос сессий `data/bot` — через `MemoryConversationStore.put`-подобную загрузку в файловое хранилище проекта и `Conversation.resume` (снимок экземпляра ядра).

## Критерии приёмки

1. `bun run check` зелёный. Тестов больше 1244, файлов не меньше 103, снимков ровно 14 — без `-u` и «obsolete».
2. Именованный тест на каждый предел: ссылок (вытеснение и отсутствие повтора), `seen`, id сигнала, текста сигнала, бесед в памяти, ревизии снимка, раскладки вариантов (каждое сообщение ≤ `options.max`).
3. Тесты круга «сохранить — перезапуск — восстановить»: экран и состояние; черновик; нажатие при совпавшем виде исполняется; при изменившемся — пометка без вызова UC; ссылки после перезапуска не повторяют прежних; мусор в хранилище — без броска.
4. Тест «в лог не идут данные собеседника» для беседы и узла; тест «текст отвергнутого входа — только в беседе автора».
5. `git diff 8a6a846 -- packages/chat-ui/src/dialog/dialog.test.ts packages/chat-ui/src/dialog/dialog-steps.test.ts packages/chat-ui/src/dialog/dialog-resume.test.ts packages/chat-ui/src/dialog/dialog-delivery.test.ts packages/chat-ui/src/dialog/dialog-graph-provider.test.ts packages/chat-ui/testing acceptance packages/core/testing packages/tg-bot package.json` пуст; `dialog/ref-table.test.ts` и `dialog/input-draft.test.ts` переехали (`git log --follow` показывает переезд), `dialog/ref-table.ts`, `dialog/input-draft.ts` удалены.
6. Список «старый тест → где проверяется» в отчёте шага E: каждый тест пяти файлов диалога, сторис и приёмки — «без правок, через фасад», два переехавших файла — «переехал в `conversation/…`, сценарии сохранены».
7. `grep -rnE "from '(node:|bun:|dmg-core/app)" packages/chat-ui/src --include=*.ts | grep -v test.ts` пуст; сканеры слов (ядро и `chat-ui`) и `track-references` зелёные.
8. В `docs/decisions.md` есть D-UI-41…48; в `debt.md` нет DEBT-UI-3, DEBT-UI-10 и DEBT-UI-16 сужены, «Последний выданный ID: DEBT-UI-17».
9. Составы: `dmg-ui/chat-ui` — 18 значений, `dmg-ui/server` содержит `RenderContexts`, корень `dmg-ui` — прежний; `smoke: ok` на коммитах шагов C2 и E (или «не запущено: причина»).
10. Аудит безопасности — без `error`.

## Отчёты

(дополняются по шагам)

### Шаг A1 — red-тесты ядра (`dmg-test-designer`, Opus, 2026-11-17)

Проверено orchestrator: `bun test` репо — 1244 pass, 3 fail, 104 файла, 14 снимков; красные — «нет модуля `./render-contexts`», «ревизия снимка сверх предела», «состав входа `dmg-ui/server`»; `bun run lint` зелёный. Новых тестов 7: `screen-runtime.test.ts` — 2 (граничный «на пределе» зелёный уже сейчас — страж границы), `render-contexts.test.ts` — 5; в `checks/package-manifest.test.ts` дополнен список. Тесты лежат незакоммиченными до шага B.

Толкования — контракт автора, закреплён тестами:

1. `RenderContexts.of` возвращает ровно `{ locale, timeZone, delegate, readOnly }`.
2. Порт `PersonPlaces.place` вызывается один раз на `of`: uuid из `of` и тот же объект `Trace`.
3. Вызывающий разрешается по тому же uuid.
4. У заместителя место ищется по uuid того, кто работает; uuid замещаемого порт не получает.
5. Вызывающий не разрешился — без броска, место из порта, оба признака `false`.
6. Экземпляр состояния между вызовами не держит; порядок обращений к порту и к вызывающему не закреплён.
7. Бросок самого порта мест тестами не задан.
8. Предел в тесте записан числом: `screen-runtime.const.ts` остаётся внутренним.

### Шаг B — ядро: место личности и предел ревизии (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `a41647a`

Гейт orchestrator: `bun run check` зелёный — biome 358 файлов, `tsc` чистый, 1251 pass, 0 fail, 104 файла, 14 снимков. Red-тесты шага A1 зелёные и не менялись. `packages/chat-ui`, `packages/tg-bot`, `acceptance/`, `package.json` не тронуты. В `docs/decisions.md` — D-UI-41 (после D-UI-27) и D-UI-42 (после D-UI-21); в `debt.md` DEBT-UI-3 удалён.

Сверх брифа (принято):

1. `RenderContexts.of` обращается к порту мест и к разрешению вызывающего параллельно; бросок порта мест или `resolve` уходит наружу отказом промиса (порты проектные, доверенные).
2. В гайде поправлены строка чеклиста §10 про сборку `RenderContext` и §3 п. 4 (фраза о пределе ревизии; оговорка, что канал вправе собрать контекст сам через `RenderFlags`). Остальной §10 — шагу E.

Что знать шагам C2 и E:

- `new RenderContexts(callers, places).of(uuid, trace)` — ровно `{ locale, timeZone, delegate, readOnly }`; экземпляр без состояния, один на узел бесед или фасад.
- Бросок порта мест беседа должна считать дефектом показа, а не внешним вводом: узел бесед ловит его как дефект беседы (решение 9, п. 5).
- Фасаду диалога нужна реализация `PersonPlaces` над прежней константой места и `RecipientCallers`.

### Шаг A2 — red-тесты данных беседы (`dmg-test-designer`, Opus, 2026-11-17)

Проверено orchestrator: `bun test` репо — 1249 pass, 5 файлов красные («нет модуля»: `ref-table`, `seen-signals`, `conversation-snapshot`, `memory-conversation-store`, `screen-fingerprint`), 108 файлов, 14 снимков; `bun run lint` зелёный (362 файла). 52 теста: `ref-table` 9 (переехал через `git mv`, 2 прежних сценария и 7 новых), `seen-signals` 4, `conversation-snapshot` 24, `memory-conversation-store` 5, `screen-fingerprint` 10. Пределы в тестах — числами, `conversation.const` не импортируется. Тест-дизайнер проверил тесты на черновой реализации (52 из 52 зелёные) и удалил её. Тесты лежат незакоммиченными до шага C1; `dialog/ref-table.ts` до шага E остаётся без своего теста.

Толкования — контракт автора, закреплён тестами:

1. Счётчик ссылок начинается с 1: первая ссылка `${epoch}1`, 36-я — `${epoch}10`.
2. `entry` возвращает запись с полем `ref`; `toJSON` — записи в порядке выдачи.
3. `rebase` меняет только `revision` у `action`/`local`/`confirm` нужного экрана с ревизией `from`; ссылки, порядок и место в очереди вытеснения прежние.
4. Таблица из снимка держит тот же предел: первая новая запись вытесняет старейшую из снимка.
5. `SeenSignals` вытесняет в порядке первого приёма: повтор id его не освежает.
6. Схема снимка сверх списка брифа: пустая ссылка, дробный номер, отрицательный номер в `screen.serial`, `draft.serial` и в записи — не по схеме. На пределе проходят 256 ссылок, 128 id, id из 256 знаков, ссылка из 16 знаков. Ограничения на `revision`, `page`, `person`, `shown` тестами не закреплены.
7. `MemoryConversationStore.put` синхронный; `put(null)` даёт `null` при `load`; каждый `load` — новый объект.
8. Отпечаток — 64 знака hex, от порядка ключей не зависит, различает стиль текста и порядок вариантов; лишние поля (`ref` у варианта, `note`) в него не входят. Отделять заметку от тела при сборке `ShownScreen` — дело беседы.

### Шаг C1 — данные беседы (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `b2d97ce`

Гейт orchestrator: `bun run check` зелёный — biome 372 файла, `tsc` чистый, 1308 pass, 0 fail, 109 файлов, 14 снимков. Red-тесты шага A2 (52) зелёные и не менялись. `src/index.ts`, `dialog/**`, `message/`, `limit/`, `messenger/`, `testing/`, `core/`, `acceptance/`, `package.json` не тронуты. В `docs/decisions.md` — D-UI-44 и D-UI-45 (после D-UI-40).

Сверх брифа (принято):

1. **У `confirm` поле `input` необязательное** (`input?: unknown` в `RefEntry`, `RefTarget` и схеме): у действия без полей вход — `undefined`, после круга JSON ключ пропадает, а valibot отвергает объект без обязательного ключа даже при `v.unknown()` — снимок отвергался бы целиком. `ActionField.initial` — тоже `v.optional`.
2. `RefTable` бросает при сборке, если эпоха не из 5 знаков `[a-z0-9]` (дефект порта `epochs`); свой тест — `ref-epochs.test.ts` (сверх списка брифа). Эпоха по умолчанию — `RefEpochs.random()`.
3. Конструктор `SeenSignals` принимает id снимка по одному, как обычный приём: повторы и сверх предела отбрасываются.
4. `CONVERSATION_TEXTS`, `MAX_SIGNAL_TEXT`, `NUMBERED_PAGE` не заведены — их добавят шаги C2 и D. Добавлены внутренние `REF_PATTERN`, типы `Serial`, `ChoiceValue`, `ShownOption`.
5. В D-UI-45 добавлена строка «Почему».

Что знать шагам C2 и D:

- **Шапки `seen-signals.ts` и `screen-fingerprint.ts` без ссылки на решение:** D-UI-43 и D-UI-46 появятся в шаге C2 — дописать ссылки там же (`RuleCatalog`).
- Снимок читается `v.safeParse(ConversationSnapshotSchema, raw)`; схема не проверяет `instance`, параметры адреса, вход подтверждения и `initial` — их проверяет ядро; `shown` — строка без проверки формата.
- `RefTable.rebase(serial, R, R + 1)` меняет только `action`/`local`/`confirm` экрана с ревизией R.
- `ScreenFingerprint.of` асинхронный и игнорирует лишние поля: заметку от тела отделяет беседа.
- `MemoryConversationStore.put` синхронный.
- `DraftJson`: `serial`, `screen`, `target`, `fields`, `values`, `answered`, `page`; значения — `ChoiceValue`.
- Ловушка сканера импортов сработала на параметре `rebase` в JSDoc (слово `from` в обратных кавычках) — в комментариях его не писать.

### Шаг A3 — red-тесты беседы и узла бесед (`dmg-test-designer`, Opus, 2026-11-17)

Проверено orchestrator: `bun test` репо — 1307 pass, 3 fail (нет модулей `./conversation`, `./conversations`; состав `dmg-ui/chat-ui` — 18), 111 файлов, 14 снимков; `bun run lint` зелёный (374 файла). 33 теста: `conversation.test.ts` 16 (14 из брифа и «отмена без живого экрана», «сборка: нет входа home»), `conversations.test.ts` 17 (пределы id и текста — двумя тестами; сверх брифа «сбой хранилища — error без данных, беседа работает в памяти» и «сборка узла — бросок»). Тест-дизайнер проверил тесты на черновой реализации (33 из 33, мутации ловятся) и удалил её. Тесты лежат незакоммиченными до шага C2.

Сцена: беседа — `RuntimeKit` на локальном наборе экранов без полей (главный: «Сохранить» — UC, «Дальше» — переход, «Отметить» — локальное; пустой вид), эпохи `ep001…`, перечитывание — `kit.refresh.emit` и `settled()`; узел — `ExampleApp` и `UiServer` во временном каталоге, тестовая обёртка бэкенда вызова держит один UC, вход `card` тестового приложения ведёт на карточку, «перезапуск» — `close()` и новый узел с новым `MemoryMessenger` на том же хранилище.

Толкования — контракт автора, закреплён тестами:

1. `Conversation.receive` — `true` принятому сигналу, `false` повтору; повтор не даёт ни сообщения, ни ответа.
2. `answer` уходит без текста, последней записью журнала после всех показов сигнала; его получают и неизвестная ссылка, и отвергнутый пределом сигнал, и отправитель без личности, и чужой владелец, и поглощённое нажатие при невосстановленном экране.
3. Заметки без вариантов: «Такого входа нет.», «Вложения здесь не принимаются.», «Такого варианта нет.», «Экран уже закрыт.»; пометка — `Экран обновился.\n\n<вид>` со свежими ссылками.
4. Очередь: вид → вид после `stayed` → ответ первому нажатию → «Такого варианта нет.» → ответ второму.
5. Каждая ссылка варианта лежит в `snapshot().refs` со своим видом и именем.
6. `cancel` без экрана — пусто; с экраном — повтор вида (ссылки могут быть новыми).
7. Пустое сообщение — ни записи журнала, ни записи лога.
8. `meta` лога: недоставка — ровно `{ messenger, operation: 'show', reason }`, `warn`; мусор в снимке — ровно `{ messenger }`; пределы — ровно `{ messenger, kind, reason: 'signalId' | 'text' }`; нет личности и чужой владелец — содержат `{ messenger, kind }`; сбой хранилища — `error` с `{ messenger }`, текст броска в лог не идёт. Текст записи не закреплён.
9. Текст ровно 65 536 символов и id ровно 256 принимаются.
10. Отправитель без личности — снимок не создаётся; чужой владелец — снимок не перезаписывается.
11. Узел проверяет возможности и вход `home` в конструкторе.
12. После перезапуска при совпавшем виде экран заново не показывается; в снимке экземпляра ревизия R + 1.
13. Предел бесед — выгружается давнее всех нетронутая; у выгруженной нет проактивных показов, при подъёме — новая эпоха.
14. Проактивный показ — `show` с `{ initiative: true }`, ответ на сигнал — без него.
15. `settled()` беседы и узла дожидается перечитывания, запущенного до вызова (у узла — событие по шине с файловым вводом-выводом): тишины микрозадач мало. Способ выбирает автор; «пустое» локальное действие ради ожидания очереди экземпляра — нежелательный обход.

Отклонения (приняты): барьер UC — `answer` с функцией вместо `StubUcPort.hold` и тестовая обёртка бэкенда вызова; состояние в круге перезапуска тривиальное (менять его без черновика нечем — шаг D).

### Эскалация шага C2 — ожидание очереди экземпляра (решение Нурболата, 2026-11-17, в терминале)

Автор остановился до кода: `settled()` беседы и узла нельзя сделать чисто без ядра. Перечитывание по событию уходит в очередь экземпляра (`InstanceQueue`), её промис ядро наружу не отдаёт; обёртка порта перечитывания возможна только в узле и ломается на склеенных сигналах и закрытом экземпляре; тишины микрозадач мало для файлового ввода-вывода UC; таймеры запрещены (TST-04).

Решение — вариант A: аддитивная правка ядра `InstanceQueue.idle()` и публичный `ScreenInstance.settled()` («задачи, поставленные до вызова, отработали»), тест в `screen-refresh.test.ts`, запись **D-UI-49** в разделе «Исполнитель и контракт канала». Вносит автор шага C2 по TDD. Отвергнуто: счёт сигналов в узле бесед (хрупко, у внутренней беседы `settled()` не было бы); «пустое» локальное действие ради ожидания.

Тактическое (orchestrator): `ConversationSpec.traces` — структурный тип `{ next(): Trace }`, узел собирает след с `app.channel`; сбой хранилища — `error` с `{ messenger, operation: 'load' | 'save' }`.

### Шаг C2 — беседа, узел бесед, ожидание очереди экземпляра (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `d7bf572`

Гейт orchestrator: `bun run check` зелёный два прогона подряд — biome 381 файл, `tsc` чистый, 1343 pass, 0 fail, 111 файлов, 14 снимков; `bun run smoke` на `d7bf572` — `smoke: ok` (`dmg-ui/chat-ui` — 18 экспортов, `dmg-ui/server` — 6). Red-тесты шага A3 (33) зелёные и не менялись. `dialog/**`, `testing/`, `acceptance/`, `tg-bot/`, `package.json`, `debt.md`, README, `llms.txt` не тронуты. В `docs/decisions.md` — D-UI-43, D-UI-46 («Мессенджеры») и D-UI-49 («Исполнитель и контракт канала»).

Правка ядра (по TDD, тест сначала красный): `InstanceQueue.idle()`, `ScreenInstance.settled()`, два теста в `screen-refresh.test.ts`, предложение в гайде §6.

Раскладка сверх брифа: `conversation-screens.ts` (живой экран: открыть, восстановить с отпечатком и `rebase`, показ, недоставка), `conversation-log.ts` (записи лога без данных), `conversation-queue.ts`, `peer-queues.ts` (очереди узла по собеседнику).

Сверх брифа или иначе (принято):

1. **Черновик в снимке в этом шаге не хранится и не переносится** — снимков с черновиком ещё нет; хранение и перенос ревизии цели (4.2 п. 6) — шаг D.
2. Отметка «видел» ставится при постановке сигнала в очередь, а не в начале обработки: два одинаковых сигнала подряд не исполнятся оба.
3. Узел ведёт сигналы одного собеседника по одному целиком (личность, подъём из хранилища, исполнение, снимок, выгрузка): иначе два параллельных сигнала подняли бы две беседы.
4. В памяти и снимке — последние 32 `handles` живого экрана (`MAX_HANDLES`).
5. Дефект проактивного показа — `error` с `{ messenger, operation: 'refresh', name }`, процесс не падает.
6. Пределы сигнала и проверка сборки — статические `Conversation.rejects` и `Conversation.assertFits` (их зовёт и узел).
7. Экран восстановлен, вид не совпал — в снимке остаётся прежний отпечаток (что человек видел последним).
8. `settled()` беседы — цикл «хвост своей очереди → `settled()` живого экземпляра», пока за круг не появилось новых задач; у узла — очереди собеседников и `settled()` всех бесед в памяти.

Что знать шагу D (сбор входа):

- «Выберите вариант.» сейчас в двух местах `Conversation`: ветка `text` при живом экране и `press` для `action`/`local` с полями (`Conversation.hasFields`) — сюда встраивается черновик. Записи `choice`/`skip`/`page` дают «Действие сейчас недоступно.»; `rejected` без черновика показывает вид с текстом первого замечания.
- Номер черновика — из счётчика `ConversationScreens`; черновик в снимок — в `Conversation.snapshot`; перенос ревизии цели — в `ConversationScreens.wake`, рядом с `refs.rebase`.
- `ConversationReplies` строит `Message`: `screen(view, serial, lead)` → `{ message, shown }`, `shown(view)`, `note`, `exit`, `refusal`, `confirm`; ссылки вариантов — `RefTable.add` в момент показа. Вопрос поля, «Ещё» и «Пропустить» добавляются сюда же.

Что знать шагу E (фасад диалога):

- У `Conversation`: `receive(signal)` → boolean, `restore()`, `resume(json)`, `screen()` (`InstanceJson` или `undefined` — бросок делает фасад), `snapshot()`, `link(address, label)`, `settled()`, `close()`.
- Спека: `traces` — любой `{ next(): Trace }` (подходит `DialogTraces`), `contexts` — `{ context(trace) }`, `messenger` — любой `MessengerPort`, `logger` обязателен; конструктор бросает при `options.max < 3`, `options.ref < 16`, без входа home.
- Неизвестный вход сигнала `enter` даёт заметку — фасад проверяет вход до беседы, чтобы сохранить бросок.

### Шаг A4 — red-тесты сбора входа (`dmg-test-designer`, Opus, 2026-11-17)

Проверено orchestrator: `bun test` репо — 1338 pass (1343 минус пять переехавших), 9 fail (7 тестов `conversation-input` по поведению; нет модулей `./input-draft`, `./option-layout`), 113 файлов, 14 снимков; `bun run lint` зелёный (383 файла); прод-код не изменён. 24 теста: `input-draft.test.ts` 12 (переехал через `git mv`; пять прежних сценариев на данных, четыре по брифу, три сверх брифа — форма нового черновика, черновик из снимка с целью `local`, цифры у поля без вариантов — строка), `option-layout.test.ts` 5, `conversation-input.test.ts` 7. Тест-дизайнер проверил тесты на черновой реализации (1362 pass, три мутации ловятся) и удалил её. Тесты лежат незакоммиченными до шага D; `dialog/input-draft.ts` до шага E остаётся без своего теста.

Сцена `conversation-input.test.ts`: `Conversation` на `RuntimeKit` с локальными Def — форма (поле «Вид» — 7 вариантов, обязательное; «Размер» — 4 варианта, необязательное; «Заметка» — текст с `maxLength(8)` и замечанием, повторяющим введённое) и меню из 5 действий без полей; мессенджер под стражем `LimitedMessenger`, лог общий; перезапуск — новая `Conversation` на новом `RuntimeKit` и новом `MemoryMessenger` со снимком через JSON и схему.

Толкования — контракт автора, закреплён тестами:

1. Вопрос поля — `DialogReplies.field` («Выберите: Вид», «Введите: Заметка»); замечание перед вопросом через `\n\n`. Каждая страница «Ещё» повторяет текст вопроса, у экрана — текст вида.
2. Номера: `Выберите: Размер\n\n1. Малый\n2. Средний\n3. Большой\n4. Огромный`, единственная кнопка — «Пропустить». Сквозная нумерация второй страницы не закреплена.
3. «Ещё» — одна кнопка с подписью ровно «Ещё», последняя; по кругу; каждое нажатие — новое сообщение; ссылки прежних страниц того же показа действуют. Порядок «Пропустить» и «Ещё» не закреплён.
4. Отмена — одно сообщение `Ввод отменён.\n\n<вид>` с вариантами вида; `snapshot().draft` — `undefined`; ссылка прежнего шага — заметка «Действие сейчас недоступно.» без вариантов.
5. Вложение при ожидании поля — только заметка, вопрос не повторяется, черновик не меняется.
6. Черновик в снимке: `draft.screen` — номер живого экрана, `draft.serial` больше номера экрана, `snapshot.serial` не меньше `draft.serial`; после ответа на поле страница 0.
7. После перезапуска ссылки шага из прежнего мессенджера действуют; первое сообщение — вопрос следующего поля без пометки; вход исполняется один раз (ревизия цели черновика переносится).
8. Повтор отвергнутого входа: `<замечание>\n\nВведите: Заметка` и «Пропустить»; замечания нет у другого собеседника того же мессенджера и в логе.
9. `InputDraft`: точная форма `toJSON()`; номер — только строка из цифр `1…n` («0» и `n + 1` — `false`); `turn(page)` виден в `toJSON().page` и сбрасывается при ответе на поле (при `skip`/`repeat` не закреплено).
10. `OptionLayout`: `count = ceil(items / size)`, номера по 10; без номеров и при `size < 2` — `pages` с `size ≥ 1`. Случай `service > max − 2` и бросок при `max < 3` не закреплены.

Отклонения (приняты): «`MessageFit` ничего не отбрасывает» и перезапуск идут на уровне беседы под стражем, а не узла бесед. Замечание: в `conversations.test.ts` тест «в лог не идут данные собеседника» после шага D создаст задачу свободным текстом (текст уйдёт основному действию) — тест остаётся зелёным.

### Шаг D — сбор входа (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `88cad1f`

Гейт orchestrator: `bun run check` зелёный два прогона подряд — biome 387 файлов, `tsc` чистый, 1362 pass, 0 fail, 113 файлов, 14 снимков. Red-тесты шага A4 (24) зелёные и не менялись; `conversation.test.ts` и `conversations.test.ts` зелёные без правок. `dialog/**`, `testing/`, `src/index.ts`, `core/`, `acceptance/`, `package.json`, `debt.md`, README, `llms.txt`, гайд не тронуты. В `docs/decisions.md` — D-UI-47 (после D-UI-46).

Сверх брифа или иначе (принято):

1. Кроме `ConversationInput` (ведение черновика) вынесена политика исходов — `ConversationOutcomes` (`act`/`settle`/`local`, отвергнутый вход, `unavailable`); `conversation.ts` — 348 строк вместо 437. Проверка «Экран уже закрыт.» — в `ConversationScreens.onScreen`.
2. У `ConversationScreens`: `issue()` — один счётчик номеров экранов и черновиков, `shownSerial()`, `turn(serial, page)`, колбэк `rebased` рядом с `refs.rebase` (перенос ревизии цели черновика).
3. `InputDraft` сверх формы брифа: геттеры `serial`, `screen`, `target`, `shownPage`, метод `rebased(from, to)`; страница сбрасывается и при `skip`, и при `repeat`.
4. Черновик чужого экрана или уже собранный сбрасывается при обращении и в снимок не попадает.
5. Любое найденное нажатие вне шагов черновика его сбрасывает (как нынешний `Dialog`); неизвестная ссылка черновик не трогает.
6. Ревизию цели черновика у локального действия беседа проверяет и в момент исполнения.
7. Свободный текст без черновика тратит номер, даже если не подошёл к полю (пропуск в нумерации безвреден).
8. У записи `page` нет поля шага: старая «Ещё» прежнего поля листает текущее поле того же черновика — другое поле она не заполняет.
9. «Пропустить» — перед «Ещё», «Ещё» последняя; нумерация на страницах номеров сквозная.

Что знать шагу E — возможные отличия беседы от нынешнего `Dialog` (при больших лимитах фасада раскладка всегда `all`):

- действие без полей исполняется сразу, без черновика (реплики те же);
- ссылка действия с полями на закрытом экране: `Dialog` сначала спрашивал поля и давал «Экран уже закрыт.» после `act`, беседа — сразу;
- текст без живого экрана: у `Dialog` `say` давал «Выберите вариант.», беседа открывает вход home — фасаду нужна своя проверка, если тесты так делают;
- ссылка локального действия (в том числе с полями), выданная до перечитывания, даёт «Экран обновился.»;
- бросок `InputDraft.skip` на обязательном поле недостижим: проверка стоит раньше.

### Эскалация шага E — след запроса у беседы (решение Нурболата, 2026-11-17, в терминале)

Фасад готов, красным остался один сверочный тест: `testing/dialog-story.test.ts` ждёт `request:r-5`, беседа даёт `r-4`. Прежний `Dialog` брал новый след на каждый вызов ядра (действие с выходом и открытие входа «в начало» — два запроса), беседа берёт один след на сигнал собеседника.

Решение: **один след на сигнал, без исключений** — действие, выход и вход «в начало» после него идут одним запросом; правило ложится на будущий вывод `requestId` из id сигнала. Цена — единственная правка сверочных тестов: ожидание и комментарий счёта запросов в сторис (`r-5` → `r-4`); правило записывается в D-UI-43, отличие фасада — в D-UI-48. Отвергнуто: новый след после выхода (исключение, перенятое у наследия); след на каждый вызов ядра (мешает выводить `requestId` из id сигнала).

Критерий приёмки 5 брифа читать с этой оговоркой: diff сверочных тестов — только две строки сторис.

### Шаг E — фасад диалога (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `62d4489`

Гейт orchestrator: `bun run check` зелёный два прогона подряд — biome 386 файлов, `tsc` чистый, 1362 pass, 0 fail, 113 файлов, 14 снимков (без `-u`, «obsolete» нет); `bun run smoke` на `62d4489` — `smoke: ok`. `git diff 88cad1f --stat` по охраняемым путям (тесты диалога, `testing/`, `acceptance/`, `core/`, `tg-bot/`, `package.json`, `conversation/`) — только три строки `testing/dialog-story.test.ts` (счёт запросов, решение эскалации). `dialog.ts` — 120 строк, `reply-messenger.ts` — 85. В `docs/decisions.md` — D-UI-48 и правило следа в D-UI-43; `debt.md` — DEBT-UI-10 сужен (множества `seen` уведомлений диалога и страницы), DEBT-UI-16 переписан (фасад и `reply-messenger.ts`).

Список «старый тест → где проверяется»:

| Файл | Тестов | Где проверяется |
|---|---|---|
| `dialog/dialog.test.ts` | 12 | без правок, через фасад |
| `dialog/dialog-steps.test.ts` | 4 | без правок, через фасад |
| `dialog/dialog-resume.test.ts` | 4 | без правок, через фасад |
| `dialog/dialog-delivery.test.ts` | 4 | без правок, через фасад |
| `dialog/dialog-graph-provider.test.ts` | 3 | без правок |
| `testing/dialog-story.test.ts` | 1 | через фасад; правка — счёт запросов `r-5` → `r-4` (один след на сигнал) |
| `acceptance/channels-story.test.ts` | 4 | без правок, через фасад |
| `testing/example/*.test.ts`, 14 снимков | — | без правок, байт в байт |
| `dialog/ref-table.test.ts` | 2 | переехал в `conversation/ref-table.test.ts`, сценарии сохранены (шаг A2) |
| `dialog/input-draft.test.ts` | 5 | переехал в `conversation/input-draft.test.ts`, сценарии сохранены (шаг A4) |

Отличия беседы от прежнего `Dialog` в фасаде закрывать не пришлось — тесты их не задевают; все записаны в D-UI-48 как правила беседы: ссылка локального действия до перечитывания — «Экран обновился.»; ссылка действия с полями на закрытом экране — «Экран уже закрыт.» сразу; текст без живого экрана открывает вход «в начало»; выход и вход «в начало» — один запрос. В фасаде остались только броски на неизвестный вход и на `suspend` без экрана.

Сверх брифа или иначе (принято):

1. `DialogSpec.person?` — необязательный uuid личности (влияет только на `peer`/`person` беседы).
2. `ReplyMessenger` получает два массива: `notify` порта кладёт реплику во входящие (беседа `notify` не зовёт).
3. `ViewOption` остался в `dialog.types.ts` (его порождает `DialogReplies`); удалены `RefTarget`, `DraftTarget`, `ActTarget`, `ActiveDraft`.
4. Неиспользуемые позиционные параметры порта в `ReplyMessenger` — с префиксом `_` (убрать нельзя: следующие нужны) — на оценку ревьюера.
5. Пустой логгер фасада — константа в `dialog.ts` (Т14); эпохи — `RefEpochs.random`.

### Шаг F — аудит безопасности (`dmg-security-auditor`, Opus, 2026-11-17) — `git diff 8a6a846..62d4489`

Вердикт: `error` нет — пути, где сигнал исполняется от чужого имени, ссылка исполняет чужое действие или данные собеседника уходят в лог, не найдено. Четыре `warn`, пять `note`.

| № | severity | Место | Суть | Решение orchestrator |
|---|---|---|---|---|
| 1 | `warn` | `conversations.ts:147-161` | сбой `store.load` — новая беседа без сверки владельца, следующий `save` перезаписывает снимок: теряются черновик, экран, `seen`; страж «чужой не трогает чужую беседу» обходится | правка: при сбое `load` сигнал не исполнять (`error`, `answer` на нажатие, без `save`); тест «снимок не перезаписан» |
| 2 | `warn` ERR-01 | `conversation.ts:237`, `dialog.ts:56` | поиск входа `app.entries[name]` по внешнему имени: `constructor`, `toString` проходят как существующий вход, дальше бросок — «дефект беседы» вместо заметки | правка: `Object.hasOwn` в обоих местах; тест |
| 3 | `warn` | `conversations.ts:148` | чужая личность против снимка из хранилища (после перезапуска или выгрузки) не покрыта тестом | правка: тест |
| 4 | `warn` | `conversations.ts:96-119`, `conversation-screens.ts:112` | без тестов два пути отказа: бросок `people` (на `press` нет `answer`); бросок порта мест при пробуждении — экран и черновик снимка тихо теряются, следующий `save` пишет снимок без них | правка: `answer` на нажатие при броске `people`; признак ожидающего снимка снимать после успешного восстановления; тесты |
| 5 | `note` | `conversations.ts:132-134` | риск «исполнится дважды» записан только в брифе; есть ещё пути потери `seen` (сбой `save` при выгрузке, дефект после UC — `save` пропущен) | правка: снимок писать и при дефекте (`finally`); запись долга пакета с погашением «вывод `requestId` из id сигнала» |
| 6 | `note` | `conversations.ts:95, 216-235` | выгрузка чужой беседы ждётся внутри `receive` постороннего собеседника: зависший UC жертвы держит чужое обещание | долг пакета, адресат — пакет мессенджера |
| 7 | `note` | `peer-queues.ts`, `conversation-queue.ts` | очередь собеседника без предела глубины и частоты | долг пакета, адресат — пакет мессенджера |
| 8 | `note` | `conversations.ts:147-150` | первый отправитель в новый `peer` становится владельцем; связь `peer` и `sender` не сверяется (в группе — захват беседы) | риск фазам мессенджера и сообщества: адаптер сверяет `peer` и `sender` в личном чате |
| 9 | `note` | `conversation-store.types.ts`, `conversation-snapshot.ts:171-177` | `peer` — ключ хранилища без предела длины и набора знаков; схема не ограничивает `handles` и длины строк; тексты бросков `never`-веток содержат `JSON.stringify` сигнала (фасад отдаёт текст броска вызывающему) | правка: `v.maxLength` на `handles` и строки снимка, текст броска `never`-веток без данных; про `peer` в пути файла — предложение в JSDoc порта и риск вехе школы |

Проверено и чисто: личность только из `people(sender)`, место и сессия — по uuid того, кто работает; сигналы одного `peer` строго по одному; таблица ссылок своя у беседы, эпоха меняется на каждое воплощение; `rebase` привязан к паре «номер экрана и ревизия», гонка «перечитано, но не сохранено» даёт `stale`; valibot срезает лишние поля и не пропускает `__proto__`; лог пишет только мессенджер, вид, причину, операцию и имя ошибки; `settled()` и `idle()` обхода очереди не открывают.

### Шаг G — ревью фазы (`dmg-reviewer`, Opus, 2026-11-17) — `git diff 8a6a846..62d4489`

Вердикт: вернуть на точечные правки; `error` нет. Формы, составы входов, сверка фасада и пределы совпадают с брифом и принятыми отступлениями.

| № | severity | Находка | Решение orchestrator |
|---|---|---|---|
| 1 | `warn` ERR-01 | сбой `store.load` — беседа заново и перезапись снимка (то же, что находка 1 аудита) | правка — см. ниже «Сбой чтения хранилища» |
| 2 | `warn` ERR-07 | ветки `never` бросают с `JSON.stringify` сигнала или записи (`conversation.ts:227-231, 317-321`, `conversation-outcomes.ts:187-191`) | правка: в тексте броска только вид |
| 3 | `warn` | `Conversation.restore()` без вызовов и теста (экран будит ленивое пробуждение в обработке сигнала) | правка: удалить; отступление от решения 9 брифа |
| 4 | `warn` | после проактивного показа снимок не пишется: при падении без `close()` нажатие на перечитанном виде даёт «Такого варианта нет.» | правка: узел пишет снимок после проактивного показа; тест перезапуска без `close()` |
| 5 | `note` ERR-01 | при дефекте беседы снимок не пишется; бросок `people` или сборки — нажатие без `answer` | правка: `answer` и запись снимка и при дефекте; тесты |
| 6 | `note` | обещание `receive` ждёт выгрузки чужой беседы; два одновременных `unload` выгружают на одну больше | долг пакета (DEBT-UI-19), адресат — пакет мессенджера |
| 7 | `note` | `resume`/`link` не будят экран снимка: следующий сигнал поднял бы прежний экран поверх | правка: `resume` сбрасывает ожидающий снимок экрана; тест |
| 8 | `note` | в схеме нет `maxLength` у `handles`, `fields`, `answered` | правка и строки в тесте мусора |
| 9 | `note` ERR-06 | `ConversationInput.step` принимает весь `RefEntry`, `default` — бросок без `never` | правка: явное объединение трёх видов шага |
| 10 | `note` CODE-04 | ссылка D-UI-49 в последнем предложении JSDoc класса; в шапке типов ссылки посреди фразы | правка |
| 11 | `note` | D-UI-48 — «прежний `DialogSpec`», а у спеки появилось `person?`; `llms.txt:3` называет образцом `src/dialog`; предел `handles` 32 не упомянут | правка: три строки |
| 12 | `note` | `git log --follow` не видит переезд двух тестов (переписаны сильнее порога сходства) | принято как ограничение git; сверка — список шага E |
| 13 | `note` | `ConversationScreens` совмещает жизнь экрана, номера и отправку; части связаны замыканиями через порядок в конструкторе | не трогать; фазе политик — вынести отправку в отдельный класс |
| 14 | `note` | префикс `_` у позиционных параметров порта в `reply-messenger.ts` | оставить: параметры нужны по порту, правила против нет |

Сценарии без теста — добавить: сбой одного `load`; падение без `close()` после проактивного показа; бросок `people` при нажатии; недоставка `answer`; дефект проактивного показа; `resume` поверх экрана снимка; чужая личность против снимка из хранилища (аудит 3); вход с именем из прототипа (аудит 2); бросок порта мест при пробуждении (аудит 4).

Кандидат в чистку тестов (TST-08): `dialog/dialog.test.ts` — «moved … Экран уже закрыт», «stale — старая ссылка после перечитывания», «перечитывание по событию — новая реплика» повторяют `conversation/conversation.test.ts`; дубль допустим, пока жив фасад, — дописать в DEBT-UI-16.

**Сбой чтения хранилища** (решение orchestrator, меняет Т10 и толкование шага A3): сбой `save` — как прежде, `error` без данных и беседа работает в памяти; сбой `load` — сигнал не исполняется, беседа не создаётся, снимок не пишется, `error` без данных, на нажатие — `answer`, собеседнику — заметка «Сейчас не получилось. Попробуйте позже.»; следующий сигнал читает хранилище заново. Тест «сбой хранилища — беседа работает в памяти» делится на два. Почему: разовый сбой чтения не должен стирать черновик, ссылки и отсев и не должен пускать чужую личность мимо сверки владельца.

Долг пакета по итогам аудита и ревью: **DEBT-UI-18** — «действие может исполниться дважды»: повтор сигнала после перезапуска при несохранённом снимке; погашает — вывод `requestId` из id сигнала в пакете мессенджера (отсев повтора запроса платформой). **DEBT-UI-19** — нагрузка узла бесед: очередь собеседника без предела глубины и частоты, `receive` ждёт выгрузку чужой беседы; погашает — пакет мессенджера (предел или фоновая выгрузка). В гайд §7 — предложение: адаптер личного чата сверяет `peer` и `sender`; ключ хранилища `peer` в путь файла как есть не кладётся.

### Правки по аудиту и ревью (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `798ba4a`

Гейт orchestrator: `bun run check` зелёный два прогона подряд — biome 386 файлов, `tsc` чистый, 1382 pass, 0 fail, 113 файлов, 14 снимков; `bun run smoke` на `798ba4a` — `smoke: ok`. Тесты диалога, `testing/`, `acceptance/`, `tg-bot/`, `package.json`, `message/`, `limit/`, `messenger/`, `src/index.ts` не тронуты; в `packages/core` — только комментарий `screen-instance.ts`. Ожидания существующих тестов не удалялись (проверено по diff): изменён один разрешённый тест сбоя хранилища и расширены помощники сцены. Новых тестов 20: `conversations.test.ts` 17 → 24, `conversation.test.ts` 16 → 20, девять строк мусора в схеме снимка.

Сделано по пунктам (все 13, эскалаций нет):

1. Сбой чтения хранилища — сигнал не исполняется, снимок не перезаписывается, заметка собеседнику, следующий сигнал читает заново; сбой записи — беседа работает в памяти. В `meta` обеих записей кроме `{ messenger, operation }` есть `name` — имя ошибки.
2. `Object.hasOwn` в `enter`, `assertFits` и `Dialog.start`; имена `constructor`, `toString`, `__proto__` — «Такого входа нет.».
3. Тест чужой личности против снимка из хранилища.
4. Броски `people`, сборки беседы и порта мест — `error` без данных, `answer` на нажатие, экран и черновик снимка не теряются; при дефекте беседы снимок пишется.
5. Узел пишет снимок после проактивного показа: необязательный колбэк `shown` в спеке беседы, запись — в очереди собеседника, `settled()` узла её дожидается.
6. `resume` сбрасывает ожидающий экран снимка.
7. `Conversation.restore()` удалён (отступление от решения 9: экран будит обработка сигнала).
8. Тексты бросков веток `never` — только вид.
9. Пределы схемы снимка: `person` 64, отпечаток 64, подпись 1024, имена и поля 256, полей и `answered` 64, вариантов поля 1024, `handles` 32, `values` до 64 записей, строковое значение до 64 Ки.
10. `ConversationInput.step` — явное объединение видов шага, `never` в `default`.
11. Ссылки `D-UI-N` в шапках — по CODE-04.
12. Тесты недоставки `answer` и дефекта проактивного показа (тестовый `FaultyMessenger` в файле теста).
13. Документы: D-UI-43, D-UI-45, D-UI-48 уточнены; `llms.txt`; гайд §7 и §10; JSDoc `ConversationStore`; `debt.md` — DEBT-UI-18, DEBT-UI-19, дубли трёх тестов диалога в DEBT-UI-16, «Последний выданный ID: DEBT-UI-19».

Тесты пунктов 3, «сбой записи», «недоставка `answer`» и «дефект проактивного показа» закрепляют уже существовавшее поведение и красными не были; остальные сначала падали.

### Повторное ревью правок и итог фазы (`dmg-reviewer`, Opus, 2026-11-17) — `git diff 62d4489..798ba4a`, правка — `dmg-ui` `a928174`

Вердикт: принять, `error` нет. Подтверждено: запись снимка после проактивного показа идёт в очереди собеседника и не перезаписывает более свежий снимок (сверка «та же ли беседа в памяти»), взаимной блокировки нет, `settled()` узла её дожидается; при сбое чтения хранилища и бросках портов сигнал не исполняется, снимок не перезаписывается, нажатие получает ответ; ожидающий экран снимка не теряется при повторном броске; `Conversation.restore()` нигде не осиротел; тексты бросков и `meta` лога без данных; существующие тесты не ослаблены.

Одно `warn` — пределы схемы снимка действовали только при чтении: снимок сверх предела сохранялся бы без ошибки и отвергался целиком после перезапуска. Правка (автор `general-purpose`, Sonnet) — `dmg-ui` `a928174`: узел проверяет снимок той же схемой перед записью; не по схеме — снимок не пишется (прежний остаётся), `error` с `{ messenger, operation: 'save', reason: 'schema' }`, беседа работает в памяти; тест законного крупного снимка на пределах; `StepEntry` перечислен вариантами без утилит типов. Гейт orchestrator: `bun run check` зелёный два прогона — biome 386 файлов, `tsc` чистый, 1384 pass, 0 fail, 113 файлов, 14 снимков; `smoke: ok` на `a928174`.

Оставлено как есть (мелочи повторного ревью): бросок самого `messenger.show` при заметке о сбое чтения (нарушение контракта порта) оставит нажатие без ответа; бросок отпечатка после успешного восстановления оставит экземпляр неприкреплённым (на практике недостижимо).

**Итог фазы.** Коммиты пакета: `a41647a` (ядро), `b2d97ce` (данные беседы), `d7bf572` (беседа, узел, ожидание очереди экземпляра), `88cad1f` (сбор входа), `62d4489` (фасад диалога), `798ba4a` и `a928174` (правки по аудиту и ревью). Тестов 1244 → 1384, файлов 103 → 113, снимков 14. Покрытие новых файлов `conversation/` — от 87 % строк (в среднем выше 95 %). Решения D-UI-41…49; долг: DEBT-UI-3 погашен, DEBT-UI-10 и DEBT-UI-16 сужены, добавлены DEBT-UI-18 и DEBT-UI-19.

**Входы следующим фазам** (сверх раздела «Риски для следующих фаз»):

- Политики показа: отправку из `ConversationScreens` вынести в отдельный класс (ревью 13); `ConversationReplies` заменяется реестром представлений; три теста `dialog.test.ts` дублируют `conversation.test.ts` — удалить вместе с фасадом (DEBT-UI-16).
- Уведомления: `Conversation.link` — основа ссылок уведомления; беседа до первого сигнала после перезапуска проактивных показов не имеет.
- Пакет мессенджера: адаптер личного чата сверяет `peer` и `sender`; `requestId` из id сигнала гасит DEBT-UI-18; предел очереди собеседника и фоновая выгрузка — DEBT-UI-19.
- Веха школы: `peer` в путь файла хранилища как есть не кладётся; перенос сессий — через `resume` (он сбрасывает ожидающий экран снимка).
