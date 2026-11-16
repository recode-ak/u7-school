# Бриф Ф2: f2-message-port — сообщение, порт мессенджера, возможности

Репо: `~/dev/tools/dmg/dmg-ui`, база `df2caad`. Базовая линия после Ф1: 1005 pass, 93 файла, 14 снимков. Правила `rules.md` dmg-core применяются только там, где на них ссылаются документы пакета (ID — в разделе «Правила»). Образца нет: формы ниже — контракт для red-тестов и автора. Черновик — `dmg-tech-lead` (Opus), решения — orchestrator.

## Границы

- **Меняем:** новые `packages/chat-ui/src/{message,limit,messenger}/**`, новые `packages/chat-ui/testing/messengers/**`, `packages/chat-ui/src/index.ts`, `packages/chat-ui/testing/index.ts`, `checks/package-manifest.chat-ui.test.ts`, `checks/channel-word-scanner.chat-ui.test.ts` (только чтобы погасить DEBT-UI-15), а также документы из раздела «Решения пакета и документы».
- **Не трогаем:** `packages/chat-ui/src/dialog/**`, `packages/chat-ui/testing/example/**`, `packages/chat-ui/testing/dialog-story.test.ts`, `acceptance/**`, `packages/core/**`, `packages/tg-bot/**`, `package.json` (ни зависимостей, ни `exports`: входы прежние), остальные `checks/**`.
- **Поведение диалога не меняется.** `DialogReply`/`DialogOption` остаются (решение 1.6), 14 снимков совпадают байт в байт.
- **Текст в репо пакета:** нельзя «бриф», «Ф<N>», «фаза N», «ФР-N», «критерий N», `conductor/`, `u7-school`, кириллические `Т-N`/`С-N` (`checks/track-references.ts:6-19`). Это касается и имён тестов: тесты называем по содержанию, а не по номеру критерия.
- **Слова мессенджеров** запрещены во всём `packages/chat-ui`, тесты тоже (`checks/channel-word-scanner.ts:47-67`): `telegram`, `tg`, `whatsapp`, `slack`, `discord`, `viber`, `grammy`, `telegraf`, `baileys`, `twilio`, `webhook`, `keyboard`, `markup`, `mrkdwn`, а также основы `телеграм`, `ватсап`, `вотсап`, `слак`, `клавиатур`. Поэтому имён вроде `InlineKeyboard` или `replyMarkup` нет. Разрешены `message`, `button`, `chat`, `entity`, `link`, `callback`.

## Решения брифа

### 1. Сообщение — `packages/chat-ui/src/message/`

1.1. **Сообщение — это данные** (простые объекты, JSON по построению), а не класс. Классы работают над ними. Причины: порт получает данные, снимок беседы и свойства графа в следующих фазах — тоже JSON.

```ts
// message.types.ts
/** Вид сообщения. Объявлены все пять; общая часть показывает только `text`. */
export type MessageKind = 'text' | 'image' | 'audio' | 'video' | 'document';

/**
 * Стиль фрагмента — пересечение мессенджеров. `code` сочетается только с `quote`;
 * `codeBlock` — ни с чем и без ссылки; `codeBlock` и `quote` занимают целые строки.
 */
export type TextStyle = 'bold' | 'italic' | 'strike' | 'code' | 'codeBlock' | 'quote';

/** Фрагмент: строка как есть (без разметки и экранирования), стили, ссылка. */
export type TextFragment = {
  readonly text: string;
  /** Без повторов, в порядке `TEXT_STYLES`; пусто — без стилей. */
  readonly styles: readonly TextStyle[];
  /** Адрес ссылки; `text` — её подпись. */
  readonly link?: string;
};

/** Форматированный текст: фрагменты подряд; перевод строки — `\n` внутри `text`. */
export type FormattedText = readonly TextFragment[];

/** Вариант: подпись и короткая ссылка беседы. */
export type MessageOption = { readonly ref: string; readonly label: string };

export type TextMessage = {
  readonly kind: 'text';
  readonly text: FormattedText;
  readonly options: readonly MessageOption[];
};

/** Сообщение, которое уходит в порт мессенджера. */
export type Message = TextMessage;
```

```ts
// message.const.ts
export const MESSAGE_KINDS = ['text', 'image', 'audio', 'video', 'document'] as const;
export const TEXT_STYLES = ['bold', 'italic', 'strike', 'code', 'codeBlock', 'quote'] as const;
```

1.2. **Как добавятся остальные виды** (следующий трек; в коде этой фазы их нет):

```ts
export type MediaMessage = {
  readonly kind: 'image' | 'audio' | 'video' | 'document';
  readonly media: MediaSource;        // форма решается там (хранение содержимого — открыто)
  readonly caption: FormattedText;    // лимит — новое поле возможностей `caption`
  readonly options: readonly MessageOption[];
};
export type Message = TextMessage | MediaMessage;
```

Тот, кто строит сообщения (представления), ничего не правит: тип только расширяется. У мессенджеров `switch (message.kind)` с веткой `never` (ERR-06) перестанет компилироваться — это намеренно, вид добавляется вместе с его показом. Возможности уже сейчас объявляют `kinds` (решение 5), так что правило графа «вид, которого мессенджер не показывает» ляжет в готовое поле.

1.3. **Расширение мессенджера** (отключённая кнопка, цвет, язык блока кода, дата и время) — это **необязательные поля поверх общих типов** в пакете мессенджера, например `TgOption = MessageOption & { style?: … }`. Тогда общее `Message` остаётся допустимым сообщением мессенджера. Параметр типа `MessengerPort<M extends Message = Message>` в этой фазе не вводится: его можно добавить позже со значением по умолчанию, и это не ломает совместимость с исходниками (в фазе перекрытия представлений).

1.4. **Построитель** — `text-builder.ts`, класс `TextBuilder`:

```ts
export type NestedText = (inner: TextBuilder) => TextBuilder;

export class TextBuilder {
  /** Одна строка без стилей. */
  static of(text: string): FormattedText;
  text(text: string): this;
  bold(text: string | NestedText): this;
  italic(text: string | NestedText): this;
  strike(text: string | NestedText): this;
  /** Строчный код: внешние строчные стили на него не действуют, ссылки нет. */
  code(text: string): this;
  link(label: string, url: string): this;
  /** Целые строки: перед блоком и после него при нужде ставится `\n`. */
  quote(text: string | NestedText): this;
  /** Целые строки, без других стилей; язык блока — расширение мессенджера. */
  codeBlock(text: string): this;
  line(): this;       // \n
  paragraph(): this;  // \n\n
  build(): FormattedText;
}
```

Правила построителя: пустые строки пропускаются; соседние фрагменты с теми же стилями и ссылкой склеиваются; стили идут в каноническом порядке и без повторов; вложенный построитель накладывает стиль на все свои фрагменты (жирная ссылка — `.bold((b) => b.link('x', url))`). Символы `*`, `_`, `<`, `` ` `` в строке остаются текстом: экранирует мессенджер, когда переводит текст в свой формат.

1.5. **`PlainText`** — `plain-text.ts`: `static of(text: FormattedText): string` — сцепка `text` фрагментов: подпись ссылки остаётся, адрес нет. Нужен счётчику длины, помощникам и журналу подставных мессенджеров.

1.6. **`DialogReply`/`DialogOption` остаются, новые типы живут рядом.** Учебный `Dialog` переходит на `Message` вместе с беседой (Ф3–Ф4). Почему: `DialogReply` читают 6 тестов `chat-ui` и `acceptance/channels-story.test.ts:89-92` (`reply.options.find(o => o.label …)`, `press(option.ref)`); а `DialogRenderer` даёт строку снимкам (`dialog-renderer.ts:17-26`). Замена сейчас переписала бы около сотни проверок, которые беседа перепишет ещё раз. Форма `MessageOption` совпадает с `DialogOption` (`dialog.types.ts:20-23`), переход механический: `text` → `TextBuilder.of(text)`. Это временное состояние — запись DEBT-UI-16.

1.7. **«Одно или несколько»:** порт работает с одним сообщением, а экран из нескольких — это список идентификаторов показанных сообщений в беседе. Сигнатура представления `Message | readonly Message[]` и правило «варианты — у последнего» (`dmg-ui-chat.md:38`) — дело фазы политик. В этой фазе несколько сообщений даёт только `TextSplitter`.

### 2. Длина и помощники лимита — `packages/chat-ui/src/limit/`

```ts
// limit.types.ts
/** В чём меряет лимит мессенджер. */
export type LengthUnit = 'grapheme' | 'codePoint' | 'utf16' | 'utf8';
export type TextLimit = { readonly max: number; readonly unit: LengthUnit };
// limit.const.ts
export const ELLIPSIS = '…'; // U+2026: 1 графема, 1 UTF-16, 3 байта UTF-8
```

2.1. **Единица задаётся у каждого лимита** (`TextLimit.unit`), а не одна на мессенджер: у Telegram текст и ответ на нажатие считаются в UTF-16, у подписи своя мера. **Мера — видимый текст** (`PlainText`): подпись ссылки считается, адрес нет. Мессенджер, чей API считает исходник с разметкой (у Slack это `mrkdwn`), объявит меньший `max` либо получит свой счётчик позже: это решение его пакета, в этом треке таких нет.

2.2. **Графемы** — внутренний класс `Graphemes` (`graphemes.ts`): один экземпляр `new Intl.Segmenter(undefined, { granularity: 'grapheme' })`, границы считаются **по всему тексту, а не по фрагменту**, так что `e` + `\u0301` в разных фрагментах — одна графема. `Intl.Segmenter` — глобальный объект, а не импорт, поэтому `CoreImportScanner` его не касается. Типы есть в `lib: ESNext` (проверено `tsc` без DOM). Bun 1.4.4 сегментирует верно: ZWJ-семья, флаг и тон кожи — одна графема; одиночный суррогат — своя графема длины 1. UTF-8 — арифметикой по кодовым точкам (1/2/3/4; одиночный суррогат — 3, как U+FFFD) или через `TextEncoder`. Новых зависимостей нет.

2.3. **`TextLength`** — `text-length.ts`:

```ts
export class TextLength {
  constructor(private readonly unit: LengthUnit) {}
  /** Длина видимого текста (`PlainText`) в единице. */
  of(text: FormattedText): number;
  /** Длина строки: подпись варианта, ответ на нажатие. */
  ofString(text: string): number;
}
```

2.4. **`TextTrimmer`** («обрезать») — `text-trimmer.ts`:

```ts
export class TextTrimmer {
  constructor(private readonly limit: TextLimit) {}
  /** Уложился — тот же объект; иначе целые графемы и `…` в конце. */
  trim(text: FormattedText): FormattedText;
  trimString(text: string): string;
}
```

Поведение:
- бюджет = `max − длина(ELLIPSIS)`;
- графемы берутся подряд, пока сумма их длин в единице не больше бюджета, поэтому графема (ZWJ, тон, флаг, комбинируемый знак, суррогатная пара) не режется ни в одной единице;
- хвостовые пробелы последнего оставленного фрагмента снимаются;
- `…` дописывается в текст последнего оставленного фрагмента и наследует его стили и ссылку: блок кода остаётся блоком, у ссылки укорачивается подпись, адрес прежний;
- не осталось ничего — `[{ text: '…', styles: [] }]`;
- `max < 1` не бывает: так обещает схема возможностей.

2.5. **`TextSplitter`** («разбить») — `text-splitter.ts`:

```ts
export class TextSplitter {
  constructor(private readonly limit: TextLimit) {}
  /** Части не длиннее лимита; уложился — `[text]` (тот же объект внутри). */
  split(text: FormattedText): readonly FormattedText[];
}
```

Поведение:
- жадно, часть за частью. В окне до `max` берётся последняя граница высшего приоритета — абзац `\n\n`, затем строка `\n`, затем пробел. Граница принимается, если часть выходит не короче `max/2`; иначе пробуется следующий приоритет, а в последнюю очередь — граница графемы;
- разделители на месте разреза (пробелы, переводы строк) снимаются: склейка частей и снятых разделителей даёт исходный текст;
- границы внутри `link` и `code` в расчёт не идут, пока сам фрагмент укладывается в `max`: ссылка целиком переезжает в следующую часть;
- стиль на разрезе (жирный, цитата, блок кода) продолжается: обе половины фрагмента сохраняют `styles`, в плоской модели это получается само;
- графема длиннее `max` уходит отдельной частью целиком: зацикливания нет, а страж потом обрежет эту часть до `…`.

### 3. Страж лимитов — `packages/chat-ui/src/messenger/`

3.1. **Подгонка — чистый класс `MessageFit`**, без лога. Его же переиспользует правило графа «пример укладывается в лимиты» в фазе графа.

```ts
// messenger.types.ts (часть)
export type LimitName = 'text' | 'textWithOptions' | 'options' | 'label' | 'pressAnswer';
export type LimitCut = {
  readonly limit: LimitName;
  readonly max: number;
  readonly unit?: LengthUnit;   // у 'options' нет
  readonly length: number;      // исходная длина или число вариантов
  readonly index?: number;      // номер варианта у 'label'
};
export type Fitted<T> = { readonly value: T; readonly cuts: readonly LimitCut[] };

// message-fit.ts
export class MessageFit {
  constructor(private readonly capabilities: MessengerCapabilities) {}
  /**
   * Порядок: варианты сверх `options.max` отбрасываются с хвоста;
   * ссылка длиннее `options.ref` — бросок (дефект общей части);
   * подписи → `options.label`; текст → `textWithOptions`, если варианты есть, иначе `text`.
   */
  message(message: Message): Fitted<Message>;
  answer(text: string): Fitted<string>;   // `pressAnswer`; лимита нет — как есть
}
```

3.2. **Страж перед портом — декоратор `LimitedMessenger implements MessengerPort`.** Беседа в Ф3 держит его, а не голый порт.

```ts
// limited-messenger.ts
export type LimitedMessengerSpec = {
  readonly port: MessengerPort;
  readonly logger: ServerContext['logger'];   // тип из 'dmg-ui/server'
};
export class LimitedMessenger implements MessengerPort {
  readonly capabilities: MessengerCapabilities;   // те же, что у порта
  /** Возможности не по схеме — бросок при сборке. */
  constructor(spec: LimitedMessengerSpec);
  // show/update/retire/notify: MessageFit.message → запись на каждый cut → порт;
  // answer: MessageFit.answer → запись → порт. Итог порта отдаёт как есть.
}
```

3.3. **Лог.** Логгер — `ServerContext['logger']` (`packages/core/src/server/server.types.ts:60`; это `Logger` из dmg-core). Сам `Logger` есть только в `dmg-core/app` (`node_modules/dmg-core/src/app/context.ts:13`), а этот вход зона `chat-ui/src` запрещает (`checks/core-import-scanner.ts:199-212`). Источник — `'chat-ui'` (константа в `messenger.const.ts`), тексты — константы `LIMIT_TEXTS`.
- обрезка текста, подписи, ответа на нажатие: `warn('chat-ui', LIMIT_TEXTS.trimmed, { messenger, operation, limit, unit, max, length, index? })`;
- отброшенные варианты: `error('chat-ui', LIMIT_TEXTS.dropped, { messenger, operation, limit: 'options', max, length })`;
- **в записи нет** текста, подписей, адреса ссылки, `ref`, `peer`, `handle`, идентификатора нажатия (гайд §7, `docs/guides/channel-package.md:100`; D-UI-25, ERR-07). `messenger` — это `capabilities.name`, `operation` — `show | update | retire | answer | notify`;
- откуда пришло сообщение (id экрана) в этой фазе не пишется: необязательный аргумент можно добавить позже, в фазе политик.

### 4. Порт мессенджера — `messenger.types.ts`

```ts
import type { Result } from 'dmg-core';

/** Идентификатор показанного сообщения: выдаёт мессенджер, общая часть хранит как есть (JSON). */
export type MessageHandle = string;

/** Причина недоставки — без данных. */
export type UndeliveredReason =
  | 'window'       // нет права писать первым сейчас
  | 'blocked'      // собеседник недоступен (запретил, удалён)
  | 'rejected'     // мессенджер отверг сообщение (форма, лимит) — дефект показа
  | 'unavailable'; // сбой транспорта или предел частоты — временно
export type Undelivered = { readonly reason: UndeliveredReason };
export type Delivery<T> = Result<T, Undelivered>;

export type SendOptions = {
  /** Не ответ на сигнал собеседника, а по инициативе (перечитывание по событию). */
  readonly initiative?: boolean;
};
export type Updated = { readonly handle: MessageHandle; readonly edited: boolean };

/** Порт мессенджера: намерения общей части, способ выбирает мессенджер. Недоставка — значение, не бросок. */
export type MessengerPort = {
  readonly capabilities: MessengerCapabilities;
  /** Новое сообщение. */
  show(peer: string, message: Message, send?: SendOptions): Promise<Delivery<MessageHandle>>;
  /** Показанное сообщение должно выглядеть так: правка на месте или новое (тогда `edited: false` и новый handle). */
  update(peer: string, handle: MessageHandle, message: Message, send?: SendOptions): Promise<Delivery<Updated>>;
  /** Варианты сообщения больше не действуют: убрать, отключить или ничего; `message` — вид после ухода с прежними вариантами; `chosen` — ref нажатого. */
  retire(peer: string, handle: MessageHandle, message: Message, chosen?: string): Promise<Delivery<void>>;
  /** Нажатие принято (с текстом); ответа нет в возможностях — ничего, итог `ok`. */
  answer(peer: string, press: string, text?: string): Promise<Delivery<void>>;
  /** Уведомление: всегда по инициативе; способ (обычное сообщение, шаблон) — мессенджера. */
  notify(peer: string, message: Message): Promise<Delivery<MessageHandle>>;
};
```

- **Намерение против способа:** общая часть не спрашивает «умеешь править?» перед `update`, а читает `edited` из итога. Требование spec «у мессенджера без правки всегда новое» вытекает из смысла `update`. `retire` — «косметика»: мессенджер без правки ничего не делает. `answer` вызывается на каждое нажатие; что показать, если ответа нет, решает политика беседы по `capabilities.pressAnswer`.
- `peer` и `press` — непрозрачные строки мессенджера (из его сигнала, Ф3); в лог не идут.
- Бросок порта — дефект. Ожидаемая недоставка — всегда `err({ reason })`.
- Порт — `type` с методами, классы `implements` (образец — `NotificationDelivery`, `server.types.ts:48-50`); `Result`/`ok`/`err` — из корня `dmg-core` (зона разрешает).
- **Сообщество — отдельный порт `CommunityPort`** в фазе сообщества, необязательное поле `community?` у `MessengerPort`: добавляется без ломки. В этой фазе — только место в возможностях (решение 5, вопрос С2).

### 5. Возможности мессенджера

```ts
export type Initiative =
  | { readonly kind: 'always' }                    // писать первым можно всегда
  | { readonly kind: 'afterContact' }              // после первого входящего — всегда
  | { readonly kind: 'window'; readonly ms: number }; // окно после последнего входящего

export type OptionLimits = {
  readonly max: number;        // вариантов в сообщении
  readonly label: TextLimit;   // подпись варианта
  readonly ref: number;        // короткая ссылка, символов ASCII (ссылки общей части — [a-z0-9])
};

export type CommunitySignal = 'joined' | 'left' | 'added' | 'removed';
export type CommunityOperation = 'exclude' | 'invite' | 'approve' | 'inviteLink';

export type MessengerCapabilities = {
  readonly name: string;                    // имя для лога и графа
  readonly kinds: readonly MessageKind[];   // содержит 'text'
  readonly edit: boolean;
  readonly text: TextLimit;                 // текст без вариантов
  readonly textWithOptions: TextLimit;      // текст сообщения с вариантами
  readonly options: OptionLimits;
  readonly pressAnswer?: TextLimit;         // нет — ответ на нажатие не показывается
  readonly form: boolean;                   // форма целиком (место; не реализуется)
  readonly initiative: Initiative;
  readonly community: {
    readonly signals: readonly CommunitySignal[];
    readonly operations: readonly CommunityOperation[];
  };
};
```

- Явный тип плюс схема valibot `MessengerCapabilitiesSchema: v.GenericSchema<unknown, MessengerCapabilities>` (`capabilities-schema.ts`). Это образец репо: `packages/core/testing/page/wire/page-messages.ts:14,80`.
- Схема нестрогая (`v.object`): пакет мессенджера вправе добавить свои поля.
- Что проверяет схема: `max` — целые `≥ 1`, `ms` — целое `≥ 1`, `kinds` содержит `'text'`, единица из `LENGTH_UNITS`.
- Значения JSON-представимы (без `undefined` в значениях, без `Map`): они пойдут в свойства узла графа. Схема пригодится и правилу графа, и стражу при сборке.
- Все лимиты — числа. Мессенджер без объявленного предела (у Telegram — число вариантов, подпись: `dmg-ui-chat.md:50-51`) объявляет практическое число по своей документации; это делает пакет мессенджера.

### 6. Подставные мессенджеры — `packages/chat-ui/testing/messengers/`

Один класс, поведение выводится из возможностей. Два набора — статическими фабриками.

```ts
// memory-messenger.types.ts
export type MemoryMessengerSpec = {
  readonly capabilities: MessengerCapabilities;
  readonly clock?: () => number;   // мс; нужно окну инициативы (TST-04: без таймеров)
};
export type MessengerEntry =
  | { readonly op: 'sent'; readonly via: 'show' | 'update' | 'notify'; readonly peer: string; readonly handle: MessageHandle; readonly message: Message }
  | { readonly op: 'edited'; readonly peer: string; readonly handle: MessageHandle; readonly message: Message }
  | { readonly op: 'retired'; readonly peer: string; readonly handle: MessageHandle; readonly message: Message; readonly chosen?: string }
  | { readonly op: 'answered'; readonly peer: string; readonly press: string; readonly text?: string }
  | { readonly op: 'undelivered'; readonly via: 'show' | 'update' | 'retire' | 'answer' | 'notify'; readonly peer: string; readonly reason: UndeliveredReason };

// memory-messenger.ts
export class MemoryMessenger implements MessengerPort {
  readonly journal: MessengerEntry[] = [];
  readonly capabilities: MessengerCapabilities;
  constructor(spec: MemoryMessengerSpec);
  /** «Правит сообщения, вариантов много». */
  static editing(): MemoryMessenger;
  /** «Не правит, три варианта, окно инициативы». */
  static windowed(clock: () => number): MemoryMessenger;
  /** Собеседник написал: окно открыто с `clock()`. */
  heard(peer: string): void;
  /** Следующая операция не дойдёт с этой причиной. */
  failNext(reason: UndeliveredReason): void;
}
```

Наборы (`memory-messenger.const.ts`, наружу не экспортируются — доступны через `.capabilities`):

| поле | `editing` | `windowed` |
|---|---|---|
| `edit` | `true` | `false` |
| `text` / `textWithOptions` | 4096 / 4096 `utf16` | 4096 / 1024 `codePoint` |
| `options` | `max` 100, `label` 64 `grapheme`, `ref` 64 | `max` 3, `label` 20 `grapheme`, `ref` 256 |
| `pressAnswer` | 200 `utf16` | нет |
| `initiative` | `always` | `window`, 86 400 000 мс |
| `community` | все сигналы и операции | пусто |
| `form` / `kinds` | `false` / `['text']` | `false` / `['text']` |

Поведение:
- `show` выдаёт handle `m<N>` (сквозной счётчик экземпляра);
- `update` при `edit` и известном handle этого `peer` — `edited`, тот же handle; иначе — `sent` с новым handle и `edited: false`;
- `retire` при `edit` записывает `retired`, без правки — `ok` без записи;
- `answer` с `pressAnswer` записывает `answered`, без него — `ok` без записи;
- **окно:** `initiative: true` у `show`/`update` и всякий `notify` проходят, только если окно открыто. Для `window` открыто, если `clock() − последний heard/ответ < ms`; для `afterContact` — после первого `heard`/ответа; для `always` — всегда. Ответ (`initiative` не задан) проходит всегда и открывает окно на `clock()`: так сигнал беседы в Ф3 не обязан звать `heard`;
- **строгость:** сообщение, которое `MessageFit` изменил бы (или в котором ссылка сверх лимита), а также пустой текст без вариантов — это `rejected`. Так тест показывает, что без стража сообщение теряется;
- недоставка пишется в журнал записью `undelivered`;
- на ожидаемые случаи не бросает.

### 7. Раскладка и входы

```
packages/chat-ui/src/
  index.ts                 + экспорты (только во втором шаге автора, см. «Шаги»)
  dialog/                  без изменений
  message/  message.types.ts, message.const.ts, text-builder.ts, plain-text.ts (+ тесты)
  limit/    limit.types.ts, limit.const.ts, graphemes.ts, text-length.ts,
            text-trimmer.ts, text-splitter.ts (+ тесты)
  messenger/ messenger.types.ts, messenger.const.ts, capabilities-schema.ts,
            message-fit.ts, limited-messenger.ts (+ тесты)
packages/chat-ui/testing/
  index.ts                 + MemoryMessenger
  messengers/ memory-messenger.types.ts, memory-messenger.const.ts,
              memory-messenger.ts, memory-messenger.test.ts, messengers-boundary.test.ts
```

Экспорты пишутся прямо из файлов в `src/index.ts`, по образцу корня ядра; `index.ts` в подкаталогах не заводятся. Новые каталоги под `src/` и `testing/` зоны сканера получают сами (`checks/core-import-scanner.ts:199-236`, страж раскладки Ф1). Тесты `src/` берут подставной мессенджер относительным путём `../../testing`, как `dialog.test.ts:20`.

- **`dmg-ui/chat-ui`**, значения: прежние 7 + `TextBuilder`, `PlainText`, `TextLength`, `TextTrimmer`, `TextSplitter`, `MessageFit`, `LimitedMessenger`, `MessengerCapabilitiesSchema`. Типы: `Message`, `TextMessage`, `MessageKind`, `MessageOption`, `FormattedText`, `TextFragment`, `TextStyle`, `NestedText`, `LengthUnit`, `TextLimit`, `MessengerPort`, `MessengerCapabilities`, `MessageHandle`, `Delivery`, `Undelivered`, `UndeliveredReason`, `SendOptions`, `Updated`, `Initiative`, `OptionLimits`, `CommunitySignal`, `CommunityOperation`, `LimitName`, `LimitCut`, `Fitted`, `LimitedMessengerSpec`. Внутренние, без экспорта: `Graphemes`, константы.
- **`dmg-ui/chat-ui/testing`**: прежние 3 + `MemoryMessenger`; типы `MemoryMessengerSpec`, `MessengerEntry`.
- **`checks/package-manifest.chat-ui.test.ts`**: новый список `CHAT_UI` (15 значений) и состав `chat-ui/testing` (4); название теста состава — по новому составу.

## Шаги

Коммит — на каждый шаг с зелёным `check`; red-тесты входят в коммит шага, который их закрывает. Поэтому red-тесты пишутся двумя порциями, `dmg-test-designer` вызывается дважды.

1. **A1 — `dmg-test-designer`:** red-тесты `message/` и `limit/` (раздел «Red-тесты», п. 1–4). Готово, когда `bun test packages/chat-ui/src/message packages/chat-ui/src/limit` красный именно ими, а остальное зелёное.
2. **B — автор (`general-purpose`): сообщение и помощники лимита.** Файлы `message/*`, `limit/*`, D-UI-35 и D-UI-36 в `docs/decisions.md`. **`src/index.ts` не трогать:** прежний тест состава остаётся зелёным. Готово при зелёном `bun run check`; затем коммит.
3. **A2 — `dmg-test-designer`:** red-тесты `messenger/`, `testing/messengers/` и правка `checks/package-manifest.chat-ui.test.ts`, плюс гашение DEBT-UI-15 (п. 5–9).
4. **C — автор: порт, возможности, страж, подставные мессенджеры.** Файлы `messenger/*`, `testing/messengers/*`, экспорты обоих входов, D-UI-37…40, DEBT-UI-16, удаление DEBT-UI-15, README, `llms.txt`, гайд §3. Готово при зелёном `bun run check`, затем коммит; `bun run smoke git+file://$PWD#<sha>` — `smoke: ok`, иначе «не запущено: причина».
5. **D — `dmg-reviewer`:** формы совпадают с брифом; в логе нет данных; слов мессенджеров нет; каждый вид лимита покрыт тестом; `dialog/`, `example/`, `acceptance/`, `core/` не тронуты. Затем правки и коммит.

## Red-тесты (для `dmg-test-designer`)

1. **`src/message/text-builder.test.ts`:**
   - `of` — один фрагмент без стилей;
   - склейка соседних фрагментов с одинаковыми стилями;
   - стили в каноническом порядке, без повторов;
   - вложенный построитель накладывает стиль на все фрагменты, жирная ссылка в том числе;
   - `code` не получает внешних строчных стилей;
   - `quote` и `codeBlock` занимают целые строки — текст до и после идёт с новой строки;
   - пустые строки пропускаются, пустой построитель даёт `[]`;
   - «строка собеседника с `*_<` остаётся текстом» — без экранирования.
2. **`src/message/plain-text.test.ts`:** сцепка; у ссылки — подпись без адреса.
3. **`src/limit/text-length.test.ts`** (`test.each`, по четырём единицам; числа сверены в Bun 1.4.4):

   | строка | графемы | кодовые точки | UTF-16 | UTF-8 |
   |---|---|---|---|---|
   | `abc` | 3 | 3 | 3 | 3 |
   | `é` (U+00E9) | 1 | 1 | 1 | 2 |
   | `e\u0301` | 1 | 2 | 2 | 3 |
   | `👍🏽` | 1 | 2 | 4 | 8 |
   | `👨‍👩‍👧` | 1 | 5 | 8 | 18 |
   | `🇰🇿` | 1 | 2 | 4 | 8 |
   | `1️⃣` | 1 | 3 | 3 | 7 |
   | `\uD83D` | 1 | 1 | 1 | 3 |
   | `Хлеб` | 4 | 4 | 4 | 8 |

   Также: длина текста — по видимому тексту (адрес ссылки не считается); графема на стыке фрагментов (`e` | `\u0301`) — одна.
4. **`src/limit/text-trimmer.test.ts`:**
   - уложился — тот же объект;
   - `abcdefgh` при `utf16` 5 даёт `abcd…`, длина результата `≤ max`;
   - семья ZWJ, флаг, тон кожи и `e\u0301` целиком уходят или целиком остаются — в каждой единице;
   - графема на стыке фрагментов не режется;
   - хвостовые пробелы перед `…` снимаются;
   - `…` наследует стиль жирного фрагмента;
   - разрез внутри подписи ссылки — адрес прежний;
   - разрез внутри блока кода — блок остаётся блоком;
   - `max` 1 — `…`;
   - `trimString` у подписи — в графемах.
5. **`src/limit/text-splitter.test.ts`:**
   - уложился — `[text]`;
   - разрез по абзацу, затем по строке, затем по пробелу, затем по графеме (длинное слово, цепочка эмодзи при `utf16`);
   - каждая часть `≤ max` в своей единице;
   - «склейка частей и снятых разделителей даёт исходный текст»;
   - жирный и цитата продолжаются в следующей части;
   - блок кода режется по своей строке, обе части — блоки кода;
   - ссылка не режется, пока укладывается, — уезжает целиком;
   - графема длиннее лимита — отдельной частью.
6. **`src/messenger/capabilities-schema.test.ts`:**
   - оба набора подставных проходят схему и круг `JSON.parse(JSON.stringify(...))` без изменений;
   - `max` 0, дробное, неизвестная единица, `kinds` без `'text'`, `ms` 0 — не по схеме;
   - лишнее поле мессенджера не роняет схему.
7. **`src/messenger/message-fit.test.ts`** — по тесту на каждый вид лимита:
   - «лимит текста без вариантов»;
   - «лимит текста с вариантами: 1024 при 4096 без вариантов»;
   - «лимит числа вариантов: хвост отброшен»;
   - «лимит подписи: обрезана только длинная, `index` в cut»;
   - «лимит короткой ссылки: бросок»;
   - «лимит ответа на нажатие»;
   - уложилось — тот же объект и `cuts` пуст;
   - одно сообщение с эмодзи по-разному укладывается в `grapheme` и в `utf16`.
8. **`src/messenger/limited-messenger.test.ts`:**
   - «без стража мессенджер отвергает, со стражем сообщение доходит обрезанным» — на `MemoryMessenger.windowed`;
   - на каждый cut — одна запись `warn` с точным `meta` (`messenger`, `operation`, `limit`, `unit`, `max`, `length`, `index?`);
   - лишние варианты — `error`;
   - «в лог не идут данные собеседника»: уникальные метки в тексте, подписи, адресе ссылки, `ref`, `peer`, `press` не встречаются в `JSON.stringify(logger.records)`;
   - уложилось — записей нет;
   - ссылка сверх лимита — бросок, в журнале порта пусто;
   - `Undelivered` порта отдаётся как есть;
   - возможности не по схеме — бросок в конструкторе;
   - `answer`: текст обрезан по `pressAnswer`, а без `pressAnswer` уходит как есть.
9. **`testing/messengers/memory-messenger.test.ts`:**
   - `editing`: `show` и `update` того же handle дают `edited`; неизвестный handle — новое сообщение и `edited: false`;
   - `windowed`: `update` — всегда новое сообщение, прежнее остаётся в журнале; `retire` — `ok` без записи;
   - окно: инициатива до контакта — `window`; после ответа или `heard` — проходит; после сдвига часов на окно — `window`; `notify` — по инициативе;
   - `editing` (`always`): `notify` без контакта проходит;
   - `afterContact` на своих возможностях: закрыто до первого контакта, потом всегда;
   - `answer`: `editing` записывает, `windowed` — `ok` без записи;
   - сверх лимита и пустой текст — `rejected` с записью `undelivered`;
   - `failNext` — одна недоставка, затем как обычно;
   - handle уникальны между собеседниками.
10. **`testing/messengers/messengers-boundary.test.ts`:**
    - «подставные мессенджеры различимы тестом возможностей»: `edit`, `options.max`, `initiative`, `pressAnswer` различаются; один сценарий «показать → обновить → по инициативе после окна» даёт разные журналы — `sent, edited, sent` и `sent, sent, undelivered(window)`;
    - «одно сообщение общей части через страж — на обоих»: `editing` получает его без изменений, `windowed` — обрезанным (1024, 3 варианта, подписи 20), с записями `warn`/`error`.
11. **`checks/package-manifest.chat-ui.test.ts`:**
    - новые составы (раздел 7);
    - DEBT-UI-15: удалить три теста «резолвится по имени пакета» и тест «`dmg-ui/testing` не содержит ни одного имени `dmg-ui/chat-ui`»;
    - в `checks/channel-word-scanner.chat-ui.test.ts` удалить «список ядра по-прежнему ловит страницу».

    Сработал триггер DEBT-UI-15 «следующая правка состава входов» (`debt.md:88-91`). Число тестов всё равно растёт.

## Было → станет

| Было | Станет |
|---|---|
| реплика `DialogReply { text: string; options }` (`dialog.types.ts:26-29`) — строка, порта нет | `DialogReply` прежняя (DEBT-UI-16); рядом `Message`/`FormattedText`/`MessageOption` для порта |
| вариант `DialogOption { ref, label }` (`dialog.types.ts:20-23`) | `MessageOption` той же формы |
| «показ» — `Dialog.replies.push` (`dialog.ts:453-455`), уведомление — `inbox.push` (`dialog.ts:128-139`) | `MessengerPort.show/update/retire/answer/notify` → `Delivery<T>` (пока без потребителя) |
| лимитов и единиц длины нет | `TextLimit`/`LengthUnit`, `TextLength`, `TextTrimmer`, `TextSplitter` |
| страж и лог обрезки отсутствуют | `MessageFit` + `LimitedMessenger` (`warn`/`error` без данных) |
| возможностей нет | `MessengerCapabilities` + `MessengerCapabilitiesSchema` |
| подставного мессенджера нет | `MemoryMessenger.editing()` / `.windowed(clock)`, журнал `MessengerEntry` |
| `dmg-ui/chat-ui` — 7 значений, `chat-ui/testing` — 3 | 15 и 4 |

## Сохраняемое поведение

- Диалог, его тексты (`DIALOG_TEXTS`, `dialog-replies.ts:13-27`), `DialogRenderer`, 7 снимков `chat-ui` и 7 снимков ядра — без изменений.
- `acceptance/channels-story.test.ts` (4 теста) и `packages/chat-ui/testing/dialog-story.test.ts` — без изменений.
- Тесты, закрепляющие состав: `checks/package-manifest.chat-ui.test.ts` (правится в A2), `checks/package-manifest.testing.test.ts` (не трогать: `dmg-ui/testing` не меняется), `checks/package-manifest.test.ts` (ключи `exports` прежние), `scripts/consumer-smoke.sh` (печатает только число экспортов, правки не нужны).

## Внешние зависимости

- `dmg-core` (корень): `Result`, `ok`, `err`.
- `dmg-ui/server`: тип `ServerContext`.
- `valibot`.
- Глобальный `Intl.Segmenter` (`TextEncoder` — по желанию).
- В тестах — `MemoryLogger` из `dmg-core/testing`.
- Чужих Def и inbound нет. Новых зависимостей и направлений нет: `chat-ui/testing` → `dmg-ui/chat-ui` уже разрешено.

## Решения пакета и документы

`docs/decisions.md`, новый раздел «Мессенджеры». Записи должны лечь в том же коммите, где код на них ссылается: `RuleCatalog` сверяет `D-UI-N`.

- **D-UI-35. Сообщение — данные для порта.** `Message` с видом в типе (`MessageKind`: пять видов, показывается текст); `FormattedText` — плоские фрагменты со стилями пересечения мессенджеров и ссылкой, без разметки и экранирования; вариант — подпись и короткая ссылка; своё у мессенджера — только необязательными полями поверх общих типов. *Отвергнуто:* строка с разметкой, блоки со строчными фрагментами.
- **D-UI-36. Длина и помощники лимита.** Мера — видимый текст в единице лимита (графема, кодовая точка, UTF-16, байт UTF-8). `TextTrimmer` и `TextSplitter` режут только по границе графемы всего текста (`Intl.Segmenter`), обрезка ставит `…`. Уложить экран в лимит решает проект.
- **D-UI-37. Порт мессенджера — намерения к собеседнику.** `show`, `update`, `retire`, `answer`, `notify`; способ выбирает мессенджер: `update` без правки — новое сообщение. Итог — `Result` с причиной без данных (`window`, `blocked`, `rejected`, `unavailable`); недоставка — значение, а не бросок; `MessageHandle` непрозрачен. Сообщество — отдельный порт.
- **D-UI-38. Возможности мессенджера — JSON-данные по схеме.** Правка, лимиты текста и текста с вариантами, число, подпись и ссылка вариантов, ответ на нажатие, форма, право писать первым, виды сообщений, сообщество. Схема нестрогая.
- **D-UI-39. Страж лимитов перед портом.** Текст и подписи сверх лимита обрезаются с `warn`, лишние варианты отбрасываются с `error`, ссылка сверх лимита — бросок. В записи — мессенджер, операция, лимит, единица, предел и длина; ни текста, ни подписей, ни собеседника, ни ссылок.
- **D-UI-40. Подставной мессенджер в памяти.** `MemoryMessenger` (`dmg-ui/chat-ui/testing`) — одна реализация порта с журналом, поведение выводится из возможностей. Два набора: «правит, вариантов много» и «не правит, три варианта, окно инициативы»; окно — по часам теста.

`debt.md`: удалить DEBT-UI-15; добавить **DEBT-UI-16** «учебный диалог говорит `DialogReply`, а не `Message`; порт мессенджера им не используется» (место — `packages/chat-ui/src/dialog/dialog.types.ts`; погашает — беседа `chat-ui`); «Последний выданный ID: DEBT-UI-16». Без этого `RuleCatalog` покраснеет.

Остальные документы (`check` их не проверяет, но они должны соответствовать коду):
- `README.md:49-50` — состав входов;
- `llms.txt:5` — `dmg-ui/chat-ui` («диалоговый канал, сообщение, порт мессенджера, возможности, страж лимитов»), `dmg-ui/chat-ui/testing` (+ «подставной мессенджер»);
- `docs/guides/channel-package.md:26` — одно предложение: каналу поверх `chat-ui` нужны также сообщение, порт и возможности (подробности — в гайде «Пакет мессенджера», он пишется в финальной фазе).

`docs/reference/rules.md` не затронут: новых правил графа и проверок репо нет.

## Открытые вопросы

### Стратегические (форма публичного контракта и поведение)

Статус: С1 решён планом трека («текст из стилевых фрагментов», утверждён 2026-11-17) — вариант A, владельцу не задаётся. С2 — решён: A, ответ из herald 2026-11-17 (`q_wd2kapimxj`). С3 — решён: A, ответ из herald 2026-11-17 (`q_qvd3qixflo`; пришёл после трёх минут ожидания, с принятым по рекомендации совпал).

- **С1. Форма форматированного текста.**
  - **A (рекомендую): плоские фрагменты со стилями.** Буквально по spec, переход в `entities` прямой, разбиение тривиально: обе половины фрагмента сохраняют стили. Цена: «блок занимает целые строки» держит построитель, а не тип.
  - **B: блоки (`paragraph`, `quote`, `codeBlock`) со строчными фрагментами.** Один к одному ложится на блочные форматы, инвариант виден в типе. Цена: больше типов и кода разреза, `entities` строятся через расплющивание.
- **С2. Состав порта.**
  - **A (рекомендую): основной порт с намерениями к собеседнику, включая `notify`, — сейчас.** Сообщество — отдельный `CommunityPort` позже, необязательным полем `community?`; в возможностях место `community: { signals, operations }` уже сейчас.
  - **B: один порт со всеми операциями сейчас**, кто не умеет — `unsupported`. Цена: форма операций сообщества (личность участника, группа) объявляется до того, как её спроектировали.
  - **C: порт из частей по фазам**, `notify` тоже позже.
- **С3. Переполнение у стража (поведение для пользователя).**
  - **A (рекомендую):** текст и подпись — `…` в конце; лишние варианты — хвост отброшен с `error`; ссылка сверх лимита — бросок.
  - **B:** лишние варианты — тоже бросок: показ падает, зато тест не пропустит дефект раскладки.
  - **C:** обрезка без знака `…`.

### Тактические — приняты по рекомендации (orchestrator, 2026-11-17)

- **Т1.** Диалог остаётся на `DialogReply`, новые типы рядом, долг DEBT-UI-16 (решение 1.6).
- **Т2.** Единица — у каждого лимита; мера — видимый текст; своего счётчика мессенджера в этой фазе нет (2.1).
- **Т3.** Графемы — `Intl.Segmenter` по всему тексту; UTF-8 — арифметикой или через `TextEncoder` (2.2).
- **Т4.** Возможности: явный тип плюс `GenericSchema<unknown, …>`, нестрогий объект; все лимиты — числа; `pressAnswer` необязателен; `ref` — число символов ASCII.
- **Т5.** Порт — `type` с методами и `Result` из `dmg-core`; `MessageHandle`, `peer`, `press` — строки.
- **Т6.** Признак `initiative` в `SendOptions`; `notify` — всегда по инициативе; ответ открывает окно у подставного мессенджера.
- **Т7.** `MessageFit` чистый и отдельно от лога (его переиспользует правило графа); логгер — `ServerContext['logger']`, источник `'chat-ui'`, одна запись на cut.
- **Т8.** Один `MemoryMessenger` и две фабрики; `heard`, `failNext`; строгость через `MessageFit`.
- **Т9.** Расширение мессенджера — необязательные поля; `MessengerPort<M>` появится позже, со значением по умолчанию.
- **Т10.** Подкаталогам — без `index.ts`; экспорты — только в шаге C.
- **Т11.** DEBT-UI-15 гасится в A2.
- **Т12.** Язык блока кода и дата-время — расширения мессенджера, не общая часть.

## Правила (ID)

- ARC-08 — только публичные входы и относительные пути внутри пакета.
- ERR-01 — недоставка значением; ERR-06 — `never` в разборе вида; ERR-07 — `warn` без данных собеседника.
- CODE-02 — TS `private`; CODE-04 — `D-UI-N` одна, в шапке юнита.
- TST-04 — часы теста вместо таймеров; TST-08 — без дублей.
- ARC-09 — без `process.env`.
- Проверки репо: `ChannelWordScanner.chatUi`, `TrackReferenceScanner`, `CoreImportScanner` (зоны `chat-ui/src`, `chat-ui/testing`), `RuleCatalog`, `DocsLinkChecker`.

## Расхождения spec и плана с кодом

1. `spec.md:27` (порт: «показать, обновить, снять варианты, ответить, уведомить, сообщество») против `roadmap/dmg-ui-chat.md:24` (без «обновить» и сообщества). Сводится вопросом С2.
2. `roadmap/dmg-ui-chat.md:50-51`: у Telegram «лимит не объявлен» и подпись «—», а возможности требуют чисел. Число выбирает пакет Telegram по сверке с Bot API.
3. `Logger` есть только в `dmg-core/app` (`context.ts:13`), а зона `chat-ui/src` его запрещает (`checks/core-import-scanner.ts:199-212`). Путь — `ServerContext['logger']` из `dmg-ui/server`.
4. По гайду сбой `deliver` — бросок, который сервер пишет в `logger.error` вместе с `message` (`channel-package.md:100,116`); порт же не бросает на недоставку. Фаза уведомлений должна сама записать `Undelivered.reason` без данных и не бросать.
5. `debt.md:88-91`: триггер DEBT-UI-15 срабатывает в этой фазе.
6. «Тест на каждый вид лимита» из критериев фазы — это шесть видов (текст, текст с вариантами, число вариантов, подпись, ссылка, ответ на нажатие); у ссылки итог — бросок, а не обрезка.
7. НФТ «строки собеседника экранируются при показе» (`spec.md:59`): в `chat-ui` экранирования нет (ФР-4), его делает перевод в формат мессенджера. С `entities` экранировать нечего; проверить на аудите фазы Telegram.

## Риски для следующих фаз (что может потребовать менять форму)

- **Ф3 (беседа):**
  - у `RefTable` вида `r${n}` длина растёт без предела (`ref-table.ts:16-20`); короткая ссылка должна быть не длиннее `options.ref`, иначе страж бросит. Нужен компактный счётчик, например base36;
  - снимку беседы нужна схема `Message`/`MessageHandle`, если беседа хранит показанные сообщения;
  - форма сигнала нажатия (`press`) и обязанность звать `answer` на каждое нажатие ложатся на беседу.
- **Ф4 (политики):**
  - представлению нужно сообщение без `ref` и варианты-намерения: «Назад» можно скрыть или переставить, ссылки ставит беседа. Вероятен отдельный тип вывода представления; порт он не меняет;
  - перекрытие представления под мессенджер вводит `MessengerPort<M>`;
  - правка на месте экрана из нескольких сообщений (`dmg-ui-chat.md:90`) живёт в беседе, `update` по одному сообщению это выдерживает;
  - вид «после ухода» с подписью нажатого — это `retire(…, chosen)`.
- **Ф5:** `notify` возвращает handle — экран после уведомления новым сообщением делает беседа; что делать с недоставкой — см. расхождение 4.
- **Ф6:** правило лимитов меряет через `MessageFit`: рассинхрона со стражем нет, пока у мессенджеров нет своего счётчика.
- **Ф7:** имена `CommunitySignal`/`CommunityOperation` могут уточниться (контракт не заморожен, D-UI-5). Форма `CommunityPort` — его решение.
- **Ф8 (Telegram):**
  - сверить единицу лимита 4096 и 200 (ожидается UTF-16) и число вариантов;
  - смещения `entities` в UTF-16 считаются по фрагментам;
  - адрес ссылки — строка как есть, допустимые схемы проверяет мессенджер (аудит);
  - вариантов-URL в модели нет. Если внешние ссылки-кнопки понадобятся, это новое поле варианта; общей части оно не ломает.
- **Следующий трек:** `MediaMessage` расширит объединение, и `switch` мессенджеров по `kind` перестанет компилироваться — это намеренно. Мессенджер, считающий исходник с разметкой (у Slack `mrkdwn`), потребует своего счётчика.

## Критерии приёмки

1. `bun run check` зелёный. Тестов больше 1005, файлов не меньше 93, снимков ровно 14 — без `-u` и «obsolete».
2. Именованный тест на каждый вид лимита из шести (`message-fit.test.ts`), в том числе на составные символы: в `text-length`, `text-trimmer`, `text-splitter` есть ZWJ, тон, флаг, `e\u0301`, одиночный суррогат и графема на стыке фрагментов.
3. Тест записи в лог при обрезке (точный `meta`) и тест «в лог не идут данные собеседника».
4. Тест «подставные мессенджеры различимы тестом возможностей»: оба набора проходят схему и JSON-круг.
5. `git diff df2caad -- packages/chat-ui/src/dialog packages/chat-ui/testing/example packages/chat-ui/testing/dialog-story.test.ts acceptance packages/core packages/tg-bot package.json` пуст.
6. `grep -rnE "from '(node:|bun:|dmg-core/app)" packages/chat-ui/src --include=*.ts | grep -v test.ts` пуст; сканер слов `chat-ui` зелёный.
7. В `docs/decisions.md` есть D-UI-35…40; в `debt.md` нет DEBT-UI-15, есть DEBT-UI-16, «Последний выданный ID: DEBT-UI-16».
8. Составы `dmg-ui/chat-ui` (15) и `dmg-ui/chat-ui/testing` (4) закреплены тестом; `smoke: ok` на коммите шага C (или «не запущено: причина»).
9. В коде и документах репо пакета нет слов трека: `track-references` зелёный.

## Отчёты

(дополняются по шагам)

### Шаг A1 — red-тесты сообщения и лимита (`dmg-test-designer`, Opus, 2026-11-17)

Проверено orchestrator: `bun test packages/chat-ui/src/message packages/chat-ui/src/limit` — 5 файлов красные (нет модулей); `dialog`, `testing`, `acceptance`, `checks` — 494 pass; `bun run lint` зелёный. 125 тестов: `text-builder` 20, `plain-text` 3, `text-length` 11, `text-trimmer` 40, `text-splitter` 51. Таблица длин брифа совпала с Bun 1.4.4. Тесты лежат незакоммиченными до шага B.

Толкования недоопределённого поведения — контракт автора, закреплён тестами:

*TextBuilder*
1. `TextBuilder.of('')` — `[]`.
2. У фрагмента без ссылки ключа `link` нет (круг JSON строго равен исходному).
3. Соседние ссылки с одним адресом склеиваются, с разными — нет; текст рядом со ссылкой не склеивается.
4. Склейка работает через вложенность: `.bold(b => b.text('раз')).bold(' два')` — один фрагмент.
5. Строчные стили сочетаются с `quote` (`['bold','italic','quote']`); `code` внутри `quote` — `['code','quote']`, внешний `bold` на код не действует.
6. `codeBlock` внутри `bold` — только `['codeBlock']`.
7. Перевод строки у блока — только при нужде: отдельным фрагментом без стилей, склеивается с соседним простым текстом; перед блоком его нет в начале текста и после `\n`; после блока — только перед содержимым, не начинающимся с `\n`; в конце текста перевода нет.
8. `line()` и `paragraph()` — простой текст без стилей.
9. Пустое пропускается: строки, вложенный построитель, `link('', url)`, `code`, `codeBlock`, `quote`; пустая цитата переводов строки не ставит.

*TextTrimmer*
10. Хвостовые пробелы снимаются как `trimEnd()`, включая `\n`.
11. Последний оставленный фрагмент после снятия пробелов пуст — `…` пишется в него с его стилями.
12. Фрагменты после разреза отбрасываются; длина ровно `max` — тот же объект.
13. «Не осталось ничего» — `[{ text: '…', styles: [] }]` без стилей исходного фрагмента.
14. `trimString` — как `trim` с одним фрагментом.

*TextSplitter*
15. Окно — самый длинный префикс из целых графем не длиннее `max`; граница — начало разделителя, сам разделитель в окно влезать не обязан.
16. Порог `max/2` — по длине части без разделителя, в единице лимита, дробно; у разреза по графеме порога нет.
17. Снимается ровно найденный разделитель, а не вся пробельная серия.
18. Внутри ссылки и фрагмента `code`, укладывающихся в `max`, границ нет (в том числе границ графем); края фрагмента считаются; на `codeBlock` защита не распространяется.
19. Ссылка длиннее `max` режется по своим границам, обе части сохраняют `link`.
20. Графема длиннее `max` — отдельной частью; если таков весь текст, результат — новый массив.

Уточнение к решению 5 (для шагов A2 и C): при `utf8` и `max` 1–2 знак `…` (3 байта) длиннее лимита. Схема возможностей требует у каждого `TextLimit` `max` не меньше длины `ELLIPSIS` в его единице (`utf8` — 3, остальные — 1).

### Шаг B — сообщение и помощники лимита (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `f0cd967`

Гейт orchestrator: `bun run check` зелёный — biome 342 файла, `tsc` чистый, 1130 pass, 0 fail, 98 файлов, 14 снимков. Red-тесты шага A1 (125) зелёные и не менялись. В `docs/decisions.md` — раздел «Мессенджеры», записи D-UI-35 и D-UI-36. `packages/chat-ui/src/index.ts` не тронут: во вход новое не выведено (шаг C).

Сверх брифа (принято):

1. `limit/measured-text.ts` — внутренний `MeasuredText`: графемы всего текста, смещения и накопленные длины в единице, поиск дальней границы бинарным поиском; общая основа обрезки и разбиения. Каждая графема меряется один раз.
2. `PlainText` — закрытый конструктор и `static of` поверх метода экземпляра (как `UiRules` ядра); `Graphemes` — класс над строкой со статическим сегментатором: класс из одних статических членов biome не пропускает.
3. `NestedText` берёт фрагменты из построителя, который вернула функция; признаки «начался с блока» и «последним стоит блок» передаются наружу.
4. После блока, который сам кончается на `\n`, перевод строки не ставится. Стиль поверх блока кода игнорируется, включая цитату.
5. Неделимость в `TextSplitter` — по одному фрагменту; разделитель в самом конце текста снимается; если после неделимого фрагмента ни одна граница не подошла, разрез идёт по краю окна (защита от зацикливания).

Что знать шагам A2 и C:

- **Ловушка сканера импортов:** `CoreImportScanner` принимает слово `from` в обратных кавычках с текстом после него в JSDoc за импорт (DEBT-UI-5 пакета). В комментариях так не писать.
- «Изменил бы» у стража можно проверять тождеством: `TextTrimmer.trim` возвращает тот же объект, если текст уложился; `trimString` — равную строку.
- `ELLIPSIS` — в `limit/limit.const.ts`, во вход не экспортируется; порог схемы возможностей — `new TextLength(unit).ofString(ELLIPSIS)` (уточнение к решению 5 выше).
- У `TextLength` единица закрытая: запись лога берёт её из `TextLimit`.
- В `message.const.ts` есть внутренние `INLINE_STYLES` и `LINE_BREAK` — в состав входа не выводить.
- Часть разбиения может кончаться на `\n`, если абзац отвергнут порогом половины лимита (толкование 17).
- Код использует `Array.prototype.at` и `Intl.Segmenter`: `tsc` репо чистый; у потребителя это проверит `smoke` после вывода во вход (шаг C).

### Шаг A2 — red-тесты порта, возможностей, стража и подставных мессенджеров (`dmg-test-designer`, Opus, 2026-11-17)

Проверено orchestrator: `bun test packages/chat-ui/src/messenger packages/chat-ui/testing/messengers checks/package-manifest.chat-ui.test.ts` — 5 файлов красные (нет модулей) и 2 теста новых составов; остальное — 1123 pass, 98 файлов, 14 снимков; `bun run lint` зелёный (347 файлов). 118 тестов: `capabilities-schema` 38, `message-fit` 13, `limited-messenger` 22, `memory-messenger` 43, `messengers-boundary` 2. По DEBT-UI-15 удалено 5 тестов (1130 → 1125 до новых). Тесты лежат незакоммиченными до шага C. Ожидаемые значения обрезки посчитаны вручную, на реализации не проверены: расхождение теста с брифом на шаге C — эскалация, а не правка теста автором.

Толкования недоопределённого поведения — контракт автора, закреплён тестами:

*Схема возможностей*
1. `options.ref` — целое `≥ 1`. `kinds` — только из пяти видов, пустой массив не по схеме. Неизвестные вид инициативы, сигнал и операция сообщества — не по схеме.
2. Порог по длине `…` (`utf8` — 3, остальные — 1) действует во всех четырёх местах `TextLimit`: `text`, `textWithOptions`, `options.label`, `pressAnswer`.
3. Выход схемы на наборах строго равен входу: у `windowed` ключа `pressAnswer` нет вовсе.

*MessageFit*
4. В `LimitCut` нет лишних ключей: у `options` нет `unit` и `index`, у текста нет `index`. `index` — с нуля, среди оставленных вариантов.
5. Ссылка отброшенного варианта не проверяется. Порядок разрезов: варианты, подписи, текст. Входное сообщение не меняется.

*LimitedMessenger*
6. Источник записи — `'chat-ui'`, тексты — `LIMIT_TEXTS.trimmed` / `LIMIT_TEXTS.dropped` из `./messenger.const`. `meta` — ровно `{ messenger, operation, ...cut }`, записи идут в порядке разрезов.
7. Уложилось — порт получает тот же объект сообщения. `peer`, `handle`, `send`, `chosen`, `press` и отсутствующий `text` уходят в порт как есть. `capabilities` стража — тот же объект, что у порта.
8. Бросок на ссылке сверх лимита — синхронный или отклонённым промисом: тест принимает оба.

*MemoryMessenger*
9. Имена наборов (`capabilities.name`) не закреплены, только непусты. Конструктор хранит переданный объект возможностей.
10. `update` с handle другого собеседника — новое сообщение. Неудачная операция не тратит счётчик handle.
11. Окно у каждого собеседника своё; открыто при `clock() − последний контакт < ms` (строго меньше). Ответ без `initiative` — контакт и для `afterContact`.
12. В записи журнала нет ключа `chosen` / `text`, если значение не передано. Пустой текст с вариантами доставляется.
13. Строгость распространяется на `update`, `retire`, `notify` и `answer` (длиннее `pressAnswer` — `rejected`). Ссылка сверх лимита — `rejected`, без броска. `failNext` действует и на `answer`.

Решения orchestrator по замечаниям отчёта:

- В `checks/package-manifest.chat-ui.test.ts` остался четвёртый тест «резолвится по имени пакета» — у `dmg-ui/tg-bot`; он дублирует «пустой каркас — экспортов нет». Удаляется на шаге C вместе с гашением DEBT-UI-15 (TST-08).
- С удалённым тестом «список ядра по-прежнему ловит страницу, а chat-ui — нет» ушла половина «`chat-ui` не ловит слово page». Она покрыта тестом «на реальном `packages/chat-ui` — ноль нарушений»: слово `page` в каталоге встречается. Восстанавливать не нужно.

### Шаг C — порт, возможности, страж, подставной мессенджер (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `83e515c`

Гейт orchestrator: `bun run check` зелёный — biome 355 файлов, `tsc` чистый, 1242 pass, 0 fail, 103 файла, 14 снимков. `bun run smoke` на `83e515c` — `smoke: ok` (`dmg-ui/chat-ui` — 15 экспортов, `dmg-ui/chat-ui/testing` — 4). Red-тесты шага A2 зелёные; из тестов правлено одно — удалён «резолвится по имени пакета» у `dmg-ui/tg-bot` (решение orchestrator). `dialog/`, `example/`, `acceptance/`, `core/`, `tg-bot/`, `package.json`, `message/`, `limit/` не тронуты. В `docs/decisions.md` — D-UI-37…40; в `debt.md` DEBT-UI-15 удалён, добавлен DEBT-UI-16.

Сверх брифа (принято):

1. Внутренние константы `LOG_SOURCE`, `LENGTH_UNITS`, `COMMUNITY_SIGNALS`, `COMMUNITY_OPERATIONS` лежат в `messenger.const.ts` (а не в `limit.const.ts`: `limit/` не трогали). Внутренние типы `MessengerOperation` и `MemoryOperation` — во вход не выведены.
2. Текст броска `MessageFit` — «ссылка варианта длиннее N символов», без самой ссылки; ветки `never` называют только вид.
3. Методы `LimitedMessenger` — `async`: бросок на ссылке сверх лимита приходит отклонённым промисом. Возможности не по схеме — `ValiError` из `v.parse` в конструкторе.
4. `MemoryMessenger`: без `clock` часы стоят на 0; контакт — `show`/`update` без инициативы и `answer`, ставится при вызове, даже если доставка не удалась; порядок проверок — `failNext` → окно → строгость; имена наборов — `memory-editing`, `memory-windowed`.
5. В гайде о будущем гайде «Пакет мессенджера» сказано «он появится позже»: слова трека в репо пакета запрещены.

Что знать фазе беседы (она держит `LimitedMessenger`):

- `MessageFit` бросает на `ref` длиннее `options.ref` (у `editing` — 64, у `windowed` — 256): ссылкам беседы нужен компактный счётчик.
- Страж отдаёт итог порта как есть: `Undelivered` разбирает беседа.
- `edited` читается из итога `update`: у `windowed` каждый `update` даёт новый handle.
- `answer` без `text` уходит в порт без подгонки.
- У `windowed` инициатива (`{ initiative: true }`, `notify`) проходит только после контакта и в пределах суток по часам теста.

### Шаг D — ревью фазы (`dmg-reviewer`, Opus, 2026-11-17) — `git diff df2caad..83e515c`

Вердикт: принять, `error` нет; одно `warn` и семь `note`. Сверх чтения кода ревьюер прогнал 20 000 случайных текстов (стили, ссылки, семья ZWJ, флаг, тон кожи, `é`, одиночный суррогат, `1️⃣`; четыре единицы; `max` 1–15, для `utf8` — от 3): обрезка всегда в пределах `max`; каждая часть разбиения в пределах `max`, кроме части из одной графемы длиннее лимита; зацикливаний нет; склейка частей и снятых разделителей даёт исходный текст.

Подтверждено без замечаний: ERR-07 / D-UI-39 (в `meta` и текстах бросков нет данных собеседника), ERR-01, CODE-02, ARC-08, ARC-09, TST-04; шесть видов лимита покрыты именованными тестами; составы входов — по разделу 7 (15 и 4 значения); `dialog/`, `example/`, `acceptance/`, `core/`, `tg-bot/`, `package.json` не тронуты; документы соответствуют коду.

Находки и решения orchestrator:

| № | severity | Находка | Решение |
|---|---|---|---|
| 1 | `warn` CODE-04 | JSDoc `MemoryMessenger` — 9 строк без `@see`, пересказ сценариев сбоя | правка: сократить, `@see` на тест |
| 2 | `note` | `LimitedMessengerSpec` лежит в `messenger.types.ts`, а не в `limited-messenger.ts` | принято как есть: типы — в файле типов |
| 3 | `note` CODE-04 | в шапке `messenger.types.ts` только D-UI-37, а в файле ещё возможности и разрезы | правка: перечислить D-UI-37, D-UI-38, D-UI-39 |
| 4 | `note` | `MemoryOperation` повторяет внутренний `MessengerOperation` | оставлено: тип во вход не выведен; при смене состава входа — вывести и удалить копию |
| 5 | `note` | в `MemoryMessenger` проверка `options.length > max` повторяет разрез `MessageFit` | правка: удалить |
| 6 | `note` | приведение `as` в ветке `never` у инициативы | правка: `String(...)`, как в `MessageFit` |
| 7 | `note` ERR-06 | в `switch` по `LengthUnit` (`text-length.ts`) нет ветки `never`: единица не по схеме дала бы `NaN` | правка: бросающая ветка и тест |
| 8 | `note` | `TextSplitter.split([])` даёт `[[]]` — одну часть без фрагментов | поведение по брифу; закрепить тестом; беседе — см. ниже |

Дополнение к «Что знать фазе беседы»: для пустого текста `TextSplitter.split` возвращает одну пустую часть, а пустой текст без вариантов `MemoryMessenger` отвергает (`rejected`) — беседа пустые части в порт не отправляет.

Кандидаты в чистку тестов (TST-08) — дубли, предписанные этим брифом ради именованного теста различимости; записаны в `debt.md` пакета как DEBT-UI-17 (триггер — собственные сценарии беседы на двух подставных мессенджерах либо правка наборов возможностей):

- `testing/messengers/messengers-boundary.test.ts` — схема и JSON-круг наборов повторяют `capabilities-schema.test.ts`; журналы сценария — `memory-messenger.test.ts`; `windowed` через страж — `limited-messenger.test.ts`;
- `src/messenger/limited-messenger.test.ts` — запись с `limit: 'text'` повторяет тест точного `meta` и `message-fit.test.ts`.

Правки по ревью — `dmg-ui` `8a6a846` (автор шага C, Opus). Гейт orchestrator: `bun run check` зелёный — biome 355 файлов, `tsc` чистый, 1244 pass, 0 fail, 103 файла, 14 снимков; `bun run smoke` на `8a6a846` — `smoke: ok`. Сделано: находки 1, 3, 5, 6, 7 и тест к находке 8 (`split([])` — одна часть без фрагментов); в `debt.md` пакета — DEBT-UI-17, «Последний выданный ID: DEBT-UI-17». Повторное ревью не требуется: `error` не было.
