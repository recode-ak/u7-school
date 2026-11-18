# Бриф Ф3: `f3-wire` — провод WebSocket, сервер, личность

Трек `dmg-ui-web_20261118`, Фаза 3. Черновик — `dmg-tech-lead` (Opus, 2026-11-18), записал orchestrator. Spec — [spec.md](../spec.md): ФР-3, ФР-4, ФР-6, ФР-7; критерии 6 (пределы, обрыв) и 7. План — [plan.md](../plan.md).

## Решения orchestrator (2026-11-18)

- **Черновик принят целиком.** Ядро не правится; новые записи — `D-UI-71`, `D-UI-72`, `D-UI-73`. `chat-ui`, `tg-bot` и примеры не затрагиваются; в приёмочном тесте меняется только сборка `PageHost`.
- **Вопросы Нурболату** заданы пачкой через herald (`q_vcm46gssap`, срок 3 минуты, Нурболат не на связи): способ передачи пропуска и что видит человек при обрыве связи. Итог — в разделе «Открытые вопросы → Нурболату», строка «Ответ».
- **Развилки «решено без вопроса»** (14 пунктов) перенесены в `summary.md` с путём отката.
- **Долг:** записи DEBT-UI-7 и DEBT-UI-8 удаляются в этой фазе, а не в Ф11 (расхождение 12): закрытый долг не хранится, а «Место» записей после фазы указывало бы на убранный код. Пометка — в плане, Ф11.
- **Автор — два вызова подряд** (часть 1, затем часть 2), гейт `bun run check` — после части 2: после части 1 `tsc` и тесты `page-host`, `page-story`, приёмочный красные по построению (ждут новую форму `PageHostSpec`). Коммит один — «red + реализация» (workflow, шаг 8); обе задачи плана получают его SHA.
- **Лог ядра** (`module`, `uc`, `correlationId` клиента, расхождение 11) — вопрос аудитору; ядро в фазе не правится, находка `error` — отдельным решением.
- **Пометки для следующих брифов** (Ф4, Ф10, Ф11) — в план, раздел «Пометки к брифам».

Репо: `~/dev/tools/dmg/dmg-ui`, HEAD `ffee4a7`, дерево чистое. База фазы: `bun run check` — **2856** тестов, **20** снимков.

## Кратко

- **Ядро не правится.**
  - Место личности даёт `RenderContexts` (D-UI-41, `packages/core/src/server/render-contexts.ts:10-30`).
  - Подписки сессии снимает `UiSession.close` (`packages/core/src/server/ui-session.ts:113-117`).
  - Сверку вызова делает `ServerCalls` (`packages/core/src/server/server-calls.ts:34-79`).
- **Серверная половина говорит строками** через порт соединения.
- **Привязка к `Bun.serve` — только в тестах и в примере.** Структурно её делает узкий тип сокета, который настоящий сокет Bun проходит без адаптера.
- **У клиента — свой конец провода поверх сокета** (`PageSocketEnd`) и тонкий адаптер сокета браузера (`PageBrowserSocket`).
- **Простой провода в памяти — по промису обработчика сообщения, без счёта ходов.**
- **Пропуск — в cookie, источник запроса — по белому списку**, проверка до открытия соединения. Это рекомендация; вопрос Нурболату — ниже.
- **Новые решения:** `D-UI-71` (провод), `D-UI-72` (личность и источник), `D-UI-73` (что из приёма вызова уйдёт в `dmg-core`).
- **Долг:** гасятся DEBT-UI-7 и DEBT-UI-8, их записи удаляются в этой фазе.

## Расхождения spec/плана с кодом

1. **Порт сервера уже есть (ФР-3).** `PageServerPort.connect(token, push)` → `ServerLink { receive, close }` (`packages/web-ui/src/wire/page-wire.types.ts:9-24`), сервер провод не импортирует. Нет трёх вещей:
   - моста «события сокета → порт»: открытие, кадр, закрытие, двоичный кадр, кадр до `hello`, закрытие во время соединения;
   - клиентского конца поверх сокета: `ClientEnd` сейчас создаёт только `PageWire` (`page-wire.ts:46-73`).
2. **Освобождение при закрытии уже покрыто тестами на `link.close()` (ФР-4).** Spec говорит «нет теста», но тесты есть: `page-host.test.ts:372` (место соединения освобождается), `:510` (подписки сняты), `:573` (доставки нет).
   - Нет привязки к закрытию сокета.
   - Нет гонки «сокет закрыт, пока `connect` ждёт личность и место».
   - Нет отсечения отправки после закрытия на стороне моста.
   - `PageConnection.close` чистит карту подписок без вызова отписок (`server/page-connection.ts:72-77`). Утечки нет: подписки снимает `session.close()` → `subscriber.close()` (`ui-session.ts:113-117`). Порядок закрепляет тест.
3. **Предел кадра в одну сторону (DEBT-UI-8).**
   - Строку клиента режет сервер (`page-connection.ts:146`), клиент проверяет вызов до отправки (`client/wire-ports.ts:49-53`).
   - Сообщение сервера не ограничено ни при отправке (`page-host.ts:66`, `page-connection.ts:68,93,112`), ни при приёме (`page-wire.ts:121-131`, `:175-185`).
4. **Личность по токену уже есть (ФР-7).**
   - Цепочка: `tokens(token) → uuid → identities(uuid)` (`server/page-host.ts:51-53, 77-84`).
   - Клиент `uuid` не шлёт: строгие схемы (`wire/page-messages.ts:80-89`), тест мусора с `uuid` и `caller` в вызове (`page-host.test.ts:238-252`).
   - Неизвестный, пустой и длинный токен отклоняются (`page-host.test.ts:128-140`).
   - Нет способа доставить токен из браузера и проверки `Origin`.
5. **Место по умолчанию — утечка проекта в платформу.** `DEFAULT_PLACE = { 'ru-RU', 'Asia/Oral' }` (`page-host.ts:21`, `page-server.types.ts:37-38`). У мессенджеров место — обязательный порт `places: PersonPlaces` (`chat-ui/src/conversation/conversation.types.ts:351`).
6. **Обработчик провода не возвращает работу (DEBT-UI-7).**
   - `ClientEnd.onMessage(handler: (m) => void)` (`page-wire.types.ts:34`).
   - `PageWire` зовёт его и забывает (`page-wire.ts:130`), тишину ловит по `QUIET_TURNS` (`page-wire.const.ts:7`, `page-wire.ts:166-172`).
   - Тест `page-wire.test.ts:193-206` уже пишет асинхронный обработчик, но его промис игнорируется.
7. **Сканер глобалов и тесты.** Зона среды (`Bun`, `process`) — только `packages/web-ui/src/` без `.test.ts`; зона браузера — `packages/**` без `.test.ts`, кроме `web-ui/src/client/` (`checks/browser-globals.ts:32-37, 63-75`). Отсюда:
   - `Bun.serve` и `new WebSocket` в `.test.ts` разрешены;
   - нетестовый помощник в `testing/` может знать `Bun`, но не `WebSocket`;
   - **слово `WebSocket` даже в комментарии `server/` или `wire/` — нарушение** (`browser-globals.ts:27-28`). Писать «сокет».
8. **Тип `WebSocket` в общем `tsconfig` уже есть** — из `@types/bun` (`tsconfig.json:16`, `"types": ["bun", "node"]`). Типы DOM для клиентского адаптера не нужны: параметр типизируется глобальным `WebSocket`, в примере (Ф10) его даст DOM-библиотека своего `tsconfig`.
9. **Клиент Bun умеет заголовки — проверено пробником в scratchpad, Bun 1.4.4.**
   - `new WebSocket(url, { headers: { Origin, Cookie } })` доносит оба заголовка до `fetch` сервера.
   - Без заголовков `Origin` нет.
   - Отказ до открытия (`403` в `fetch`) даёт клиенту `error` и `close` с кодом `1006`.
10. **Приём вызова уже сверяется сервером (ФР-6):** `UcRoutes` и причина (`server-calls.ts:34-79`, `client-input.ts:10-24`), D-UI-28. Ф3 его не меняет — только запись `D-UI-73`.
11. **В лог ядра попадают строки клиента:**
    - `module` и `uc` в `warn` (`server-calls.ts:50-55`);
    - `correlationId` из `requestId` клиента в `error` (`:69-72`).

    Это идентификаторы до 256 символов, гайд их называет (`channel-package.md` §7). Ф3 ядро не меняет; граница «данных клиента» — решение 13, вопрос к аудитору.
12. **Записи долга закрываются раньше плана.** План удаляет закрытые записи в Ф11 (`plan.md`, Ф11, «Долг пакета»), но «Место» DEBT-UI-7 и DEBT-UI-8 указывает на код, который Ф3 убирает. Записи удаляются в Ф3 («Последний выданный» остаётся `DEBT-UI-29`).
13. **Номера.** `D-UI-71…73` в репо не встречаются (grep); последнее — `D-UI-70` (`docs/decisions.md:171`).

## Границы

Правится только репо `~/dev/tools/dmg/dmg-ui`. Условное: `W = packages/web-ui/src`.

- **Создаётся:**
  - `W/wire/page-frames.ts` — разбор строки сервера;
  - `W/server/page-outbox.ts` — отправка с пределом;
  - `W/server/page-sockets.ts` — мост сокета к порту;
  - `W/server/page-gate.ts` — источник и пропуск до открытия;
  - `W/client/page-socket.types.ts`, `W/client/page-socket-end.ts`, `W/client/page-browser-socket.ts`;
  - тесты: `W/server/page-outbox.test.ts`, `W/server/page-gate.test.ts`, `W/server/page-sockets.test.ts`, `W/client/page-socket-end.test.ts`, `W/page-socket.test.ts` (настоящий сокет Bun).
- **Правится:**
  - код: `W/wire/{page-wire.ts, page-wire.types.ts, page-wire.const.ts}`, `W/server/{page-host.ts, page-server.types.ts, page-server.const.ts}`, `W/client/page-client.ts`, `W/index.ts`;
  - тесты: `W/wire/page-wire.test.ts`, `W/server/page-host.test.ts`, `W/page-refusals.test.ts`, `W/page-assembly.test.ts`, `packages/web-ui/testing/page-story.test.ts`;
  - `acceptance/channels-story.test.ts` — только сборка `PageHost`, `:169-175`;
  - `checks/package-manifest.web-ui.test.ts`;
  - документы (раздел «Документы»).
- **Не трогается:**
  - `packages/core/**`, `packages/chat-ui/**`, `packages/tg-bot/**`, `examples/**`;
  - зоны `checks/core-import-scanner.ts` и `checks/browser-globals.ts`: новые файлы ложатся в существующие зоны;
  - представления `W/view/**`, граф `W/graph/**`, `PageRegions`, `WirePorts` (кроме того, что прямо названо), снимки.
- **Вне Ф3:**
  - **Ф4:** переподключение (смена `end` у живой вкладки), повторная подписка открытых экземпляров, `stale: 'offline'`, политика по коду закрытия (не переподключаться после отказа), входящие и отсев (DEBT-UI-10), реакция `PageClient` на обрыв сверх отказа ожидающих вызовов.
  - **Ф10:** привязка примера к `Bun.serve` (страница, сборка, сокет), выбор человека и выдача cookie, настройки сокета Bun (`maxPayloadLength`, `closeOnBackpressureLimit`, `idleTimeout`), свой `tsconfig` клиента.
  - **Ф11:** запись о смене личности в сессии (форма), сводка «что уходит в `dmg-core`».

## Решения брифа

1. **Порт сервера говорит строками (рекомендован).**
   - Сигнатура: `PageServerPort.connect(token: string, push: (text: string) => void): Promise<Result<ServerLink, 'refused'>>`.
   - Предел меряется на той самой строке, что уходит в сокет. Сериализация одна. Мост сокета сообщений не трогает. Симметрично с `ServerLink.receive(raw: string)`.
   - Цена: тестовые заглушки сервера (`page-wire.test.ts:59-95`, `page-refusals.test.ts` `BrokenServer`) и сборщик `Pushed` (`page-host.test.ts:74-86`) переходят на строки.
   - *Отвергнуто:* объекты в `push` и замер через второй `JSON.stringify` — двойная сериализация больших ответов, предел меряется не на отправленном.
   - Переиграть — дёшево.
2. **Предел «сервер → клиент» — `MAX_SERVER_TEXT = 1024 * 1024` символов** (`wire/page-wire.const.ts`, знают обе половины).
   - **Сервер — `PageOutbox`:** строка длиннее предела не отправляется.
     - `result` заменяется на `result` с тем же `id` и `SERVER_INTERNAL` — вызов не висит; так же отвечает предел вызовов (`page-connection.ts:84-88`).
     - `notification` отбрасывается.
     - Прочее (`hello`, `signal`, `watch-refused`, `refused` ограничены схемой) — отбрасывается как дефект.
     - На каждый вид — один `warn` фиксированным текстом на соединение.
   - **Клиент — `PageFrames.server(text)`** (провод в памяти и конец сокета): длина до `JSON.parse`, затем JSON, затем схема.
     - Итог — `Result<ServerMessage, PageRefusal>`; тип `PageRefusal` (`'malformed' | 'too-large'`) уже есть.
     - Длиннее или не по схеме — не доставляется, обрыв.
   - Переиграть число — одна константа.
3. **Мост сокета — `PageSockets` (`server/`).**
   - Узкий тип `PageServerSocket = { readonly data: PageAdmission; send(text: string): unknown; close(code?: number, reason?: string): void }`. Настоящий `ServerWebSocket<PageAdmission>` Bun проходит структурно; глобалов среды в коде нет.
   - **`open(socket): Promise<void>`** — `host.connect(socket.data.token, push)`, где `push` пишет в сокет, пока он не закрыт.
     - Отказ → `socket.close(PAGE_CLOSE.refused)`.
     - Промис не отклоняется.
   - **`message(socket, data: string | Uint8Array): void`:**
     - кадр до установки связи (до `hello`) — `socket.close(PAGE_CLOSE.protocol)` и `warn`: честный клиент до `hello` не пишет;
     - двоичный кадр — `refused: malformed` (как мусор, ERR-01), соединение живо;
     - текст — `link.receive(text)` сразу, без `await`: порядок начала обработки сохраняется (`watch` раньше `call`, D-UI-33);
     - отказ `receive` — `logger.error` фиксированным текстом, без текста броска: в нём может быть сообщение клиента (`page-connection.ts:166-170`).
   - **`close(socket): Promise<void>`:**
     - связь есть — `link.close()`: отсоединение доставки, подписок и сессии;
     - `connect` ещё идёт — по его завершении связь закрывается сразу, и в доставке её нет;
     - повтор — без действия; промис разрешается, когда освобождено.
   - Состояние сокета — в `Map` по объекту сокета, удаляется при закрытии.
   - Коды: `PAGE_CLOSE = { refused: 4403, protocol: 4400 }` (`wire/page-wire.const.ts`).
   - Таймеров нет: мёртвое соединение закрывает сервер сокетов по `idleTimeout` (Ф10).
4. **Клиентский конец — `PageSocketEnd` (`client/`) поверх узкого порта.**
   - Порт:
     - `PageSocket = { send(text: string): void; close(): void; listen(events: PageSocketEvents): void }`;
     - `PageSocketEvents = { message(data: unknown): void; closed(code: number): void }`.
   - `static connect(socket: PageSocket): Promise<Result<ClientEnd, 'refused'>>`:
     - первое сообщение — `hello`, и тогда `ok(end)` с контекстом;
     - закрытие до `hello` или другое первое сообщение — `refused` (сокет закрыт).
   - После `hello`:
     - нестрока, длиннее предела, не JSON или не по схеме — сокет закрыт, `onBreak` один раз;
     - `closed` — `onBreak` один раз;
     - `end.close()` закрывает сокет и даёт `onBreak` один раз;
     - после закрытия `send` молчит.
   - Промис обработчика `onMessage` конец сокета не ждёт.
   - `PageBrowserSocket implements PageSocket` (`client/page-browser-socket.ts`) — `constructor(socket: WebSocket)`:
     - подписка через `onmessage` и `onclose`; `onerror` пуст: за ним всегда приходит `close`;
     - `close()` — код `1000`.
   - Тип `WebSocket` — глобальный (из `@types/bun` здесь, из DOM в примере); браузерные глобалы в `client/` разрешены. Адаптер покрывает тест настоящего сокета: клиент Bun повторяет API браузера.
   - *Отвергнуто:*
     - `PageSocketEnd` прямо на `WebSocket` — модульные тесты потребовали бы подделку браузерного класса;
     - адаптер только в примере — непокрытая привязка.
5. **Простой провода в памяти без счёта ходов (DEBT-UI-7).**
   - `ClientEnd.onMessage(handler: (message: ServerMessage) => Promise<void> | void)`. Промис — «обработка сообщения завершена».
   - `PageWire` отслеживает промис обработчика вместе с прочей работой; `settled()` ждёт, пока множество работы не опустеет.
   - `quiet()` и `QUIET_TURNS` удаляются.
   - `PageClient.receive` возвращает `idle()` — `Promise.allSettled` по `settled()` экземпляров областей (D-UI-49), никогда не отклоняется.
   - Тупика нет: шаг очереди доставки разрешается, как только работа начата (`page-wire.ts:143-153`), поэтому `result`, которого ждёт перечитывание, доставляется, пока сигнал ещё «в работе».
   - Приёмочный тест и `page-story` (`settle`, `testing/page-story.test.ts:110-118`) без правок сценария.
   - *Отвергнуто:* `PageClient.settled()` и цикл в тестах — `wire.settled()` перестал бы ждать перечитывание, а на этом стоят 18 вызовов, в том числе приёмочный.
   - Переиграть — дёшево.
6. **Источник запроса и пропуск — `PageGate` (`server/`), до открытия соединения.** Вариант A вопроса 2.
   - `constructor(spec: PageGateSpec)`, где `PageGateSpec = { readonly origins: readonly string[]; readonly cookie: string }`. Пустой список — бросок сборки.
   - `admit(headers: PageHeaders): Result<PageAdmission, PageGateRefusal>`:
     - `PageHeaders = { get(name: string): string | null }` — структурно `Headers`;
     - `PageAdmission = { readonly token: string }`;
     - `PageGateRefusal = 'origin' | 'token'`.
   - **`Origin`** — точное совпадение строки с элементом списка. Нет заголовка, `null` или чужой — `origin`. Браузер шлёт `Origin` всегда; защита от чужой страницы, открывающей сокет с cookie человека.
   - **Пропуск** — cookie `spec.cookie` из `Cookie`:
     - ровно одно вхождение имени, значение по `PageId` (1–256);
     - нет, повтор или не по схеме — `token`.
   - Синхронно, без лога, значений не возвращает и не пишет. Привязка (тест, пример) на отказ отвечает `403`.
   - Неизвестный токен и предел соединений — уже после открытия, в `PageHost.connect`, закрытием `4403`: до `hello` клиент видит одно и то же — `refused`.
   - Переиграть на B или C вопроса 2 — меняется только `PageGate` и его тесты; порт `connect(token, …)` не зависит от способа.
7. **Личность и место — общие порты (ФР-7).** `PageHostSpec`:
   - `tokens: (token: string) => Promise<string | undefined>` — асинхронный, как `people` у мессенджеров: хранилище сессий будущего входа асинхронно;
   - `callers: RecipientCallers<U>` вместо `identities: (uuid) => RecipientCallers<U>` — как у `chat-ui` (`conversation.types.ts:350`); именно его берёт `RenderContexts`;
   - `places: PersonPlaces` — обязателен;
   - удаляются `place?`, тип `PagePlace` (и его экспорт), `DEFAULT_PLACE`.
   - Контекст `hello` — `new RenderContexts(callers, places).of(uuid, trace)`. Место — того, кто работает (uuid токена), а не замещаемого (D-UI-41).
   - Бросок `tokens` или `places` — `refused` и `logger.error` фиксированным текстом (ERR-07: не замалчивается, соединение не открыто).
   - Порядок `await` прежний: проверка `CONNECTION_LIMIT` — после последнего (`page-host.ts:55-58`).
   - Переиграть `callers` и асинхронность — дёшево: пять сборок `PageHost` в тестах.
8. **Клиент личность не шлёт, сервер её не принимает** — без изменений: строгие схемы и тесты мусора остаются. Новое — сквозная проверка на настоящем сокете: действия A записаны от A, хотя B на соседнем соединении.
9. **Привязка к Bun — в тестах (`.test.ts`) и в примере (Ф10).**
   - Вход `dmg-ui/web-ui/testing` не растёт, помощников на `Bun` в `testing/` нет.
   - Привязка в тесте — около десяти строк:
     - `Bun.serve<PageAdmission>({ hostname: '127.0.0.1', port: 0, fetch, websocket })`;
     - `fetch` — `gate.admit(req.headers)` → `403` или `server.upgrade(req, { data })`;
     - `websocket` — лямбды `open`, `message`, `close` к `PageSockets`, а не сам объект: Bun не обязан звать методы с `this`.
   - Повтор в примере допустим: он короче теста.
   - *Отвергнуто:* `BunPageServer` в `testing/` или своём входе — пакет начал бы знать среду, вход для тестов рос бы ради примера.
10. **Граница с Ф4 — что Ф3 оставляет:**
    - `ClientEnd.onBreak` срабатывает ровно один раз на закрытие сокета, остановку сервера и плохой кадр (тест на настоящем сокете);
    - `PageSocketEnd.connect` отличает `refused` (до `hello`) от обрыва (после);
    - код закрытия виден внутри конца (`PageSocketEvents.closed(code)`);
    - сервер освобождает всё на закрытии, поэтому новое соединение той же личности начинает с чистого места;
    - `WirePorts` на обрыве отказывает ожидающие вызовы (`wire-ports.ts:33, 114-119`) — без изменений.

    Ф3 не меняет `PageClientSpec.end` (одно на жизнь вкладки) и не трогает `stale`.
11. **Приём вызова и HTTP `dmg-core` — запись `D-UI-73`, кода нет (ФР-6).**
    - Остаётся в `dmg-ui`:
      - сверка `(module, uc)` с объявленным узлами сессии (`UcRoutes`, D-UI-28) — знание UI;
      - отказ command по `eventId`;
      - подписки, сигналы и `hello`.
    - Уходит в `dmg-core` вместе с приёмом по HTTP (D-17 платформы):
      - схема простой команды и пределы идентификаторов (`ClientId`, `ClaimedCause`);
      - сборка следа из `requestId` клиента с каналом;
      - вызывающий из личности транспорта (`uuid` → `RecipientCallers.resolve`);
      - сериализация результата (`SerializedResult` уже в `dmg-core`);
      - пределы тела и одновременных вызовов как настройка приёма;
      - отказ без подробностей и `warn` без данных клиента.
    - Порт «пропуск → uuid» — у проекта при любом транспорте.
    - После этого провод страницы зовёт приём платформы вместо `ServerCalls`.
12. **Долг.** DEBT-UI-7 и DEBT-UI-8 гасятся и удаляются из `debt.md` в Ф3 (расхождение 12). Новых записей нет: отзыв токена не рвёт открытое соединение — допущение `PageHost` (`page-host.ts:24-28`), записывается в `D-UI-72`; триггер пересмотра — вход и выход в школе (форма смены личности — Ф11).
13. **Лог и след.** В лог и след канала не попадают:
    - токен, cookie, значение `Origin`;
    - вход вызова и параметры адреса;
    - данные уведомления, текст броска с сообщением клиента.

    Тексты `warn` и `error` новых классов — фиксированные строки.

    След соединения — `{ channel: { name: PAGE_CHANNEL } }` без `visitorId`. Идентификаторы ядра (`module`, `uc`, `correlationId`, до 256 символов, расхождение 11) — как есть, вопрос к аудитору. Лог операций платформы — по правилам `dmg-core`, вне Ф3.

## Шаги

Слова трека — «бриф», «Ф3», «фаза N», «ФР-N», `conductor/`, `u7-school` — в код, тесты, комментарии и документы пакета не писать: их ловит `checks/track-references.test.ts:95-117`. Каждое упомянутое `D-UI-N` должно быть в `docs/decisions.md` (`checks/rule-catalog.test.ts:222`). Слово `WebSocket` вне `client/` и тестов — нарушение сканера (расхождение 7), в комментариях `server/` и `wire/` — «сокет». Таймеров и `Bun.sleep` в тестах нет: ожидание — промисы событий.

### dmg-test-designer (red-тесты отдельным шагом, прод-код не трогать)

1. **`W/wire/page-wire.test.ts`:**
   - `StubServer.connect(token, push: (text) => void)` пушит строки (`JSON.stringify(HELLO)` и т. д.);
   - убрать импорт `QUIET_TURNS`;
   - тест `:193` — «реакция клиента — промис обработчика: `settled` дожидается её и через 1000 ходов микрозадач»;
   - новый: «обработчик без промиса — `settled` не крутит ходы». Обработчик через 5 ходов шлёт `unwatch`, промиса не возвращает; сразу после `settled` сервер его ещё не получил. Красный на старом коде: 5 < 100;
   - строка сервера длиннее `MAX_SERVER_TEXT` — не доставлена, обрыв один раз, `settled` бросает «длиннее предела»;
   - ровно на пределе — доставлена.
2. **`W/server/page-outbox.test.ts`** (новый; `send` — журнал строк, `MemoryLogger`):
   - короткое сообщение — строка JSON как есть;
   - `result` длиннее предела — `{ kind: 'result', id, result: { ok: false, error: { code: 'SERVER_INTERNAL' } } }` и один `warn`;
   - два длинных `result` — два отказа, `warn` один;
   - `notification` длиннее — ничего не отправлено, `warn`;
   - ровно на пределе — отправлено;
   - в `warn` нет данных сообщения (страж-строка в `data` не встречается в `JSON.stringify(logger.records)`).
3. **`W/server/page-host.test.ts`:**
   - `world`:
     - `tokens: async (t) => TOKENS.get(t)`;
     - `callers: spec.callers ?? example.callers`;
     - `places` — A → `kk-KZ`/`Asia/Almaty`, B → `ru-RU`/`Asia/Oral`, журнал `(uuid, trace)`;
     - `Pushed.push = (text) => messages.push(JSON.parse(text))`.
   - Тест `:142` «контекст по умолчанию» → «место — из `PersonPlaces` по uuid токена»; `:160` → «у B — своё место».
   - Новые:
     - заместитель — место того, кто работает (uuid A при `DelegateCaller(A, B)`);
     - `places` бросил — `refused`, `error` фиксированным текстом, соединения нет;
     - `tokens` бросил — так же;
     - уведомление с `data` длиннее `MAX_SERVER_TEXT` через `host.delivery.deliver` — соединение его не получило, `warn` есть;
     - лог без пропуска: соединение с неизвестным токеном-стражем и с известным плюс вызов со стражем во входе — стражей нет в `JSON.stringify(logger.records)`.
4. **`W/server/page-gate.test.ts`** (новый; заголовки — `new Headers({...})`):
   - разрешённый `Origin` и cookie — `ok({ token })`;
   - cookie среди других (`a=1; dmg_page=t1; b=2`) — найдена;
   - нет `Origin`, `Origin: null`, чужой домен, тот же домен с другим портом или схемой — `origin`;
   - нет cookie, пустое значение, длиннее 256, имя дважды — `token`;
   - чужой `Origin` при верной cookie — `origin`: источник проверяется первым;
   - пустой список источников — бросок в конструкторе.
5. **`W/server/page-sockets.test.ts`** (новый):
   - Подделки:
     - `FakeSocket implements PageServerSocket` — `data`, журнал `sent`, `closed?: number`;
     - хост — заглушка `PageServerPort` с управляемым `connect` (отложенный промис), журналами `receive` и числом `close` у связи.
   - Тесты:
     - `open` — `connect` получил `data.token`; пуш хоста уходит в `sent` строкой;
     - отказ хоста — `close(4403)`, `sent` пуст;
     - кадры после связи — в `receive` в порядке прихода, без ожидания предыдущего (второй начат, пока первый висит);
     - кадр, пока `connect` не завершён, — `close(4400)`, один `warn`, `receive` не вызван;
     - двоичный кадр (`new Uint8Array([1])`) — в `sent` `{"kind":"refused","reason":"malformed"}`, `receive` не вызван, соединение живо;
     - `close` при живой связи — `link.close` один раз; повтор `close` и кадр после него — без действия;
     - `close`, пока `connect` висит, затем `connect` завершён `ok` — `link.close` вызван, пуш после закрытия в `sent` не попал;
     - отклонённый `receive` — `error` без текста броска, промис не висит, необработанного отказа нет;
     - в логе нет токена и содержимого кадров (стражи).
6. **`W/client/page-socket-end.test.ts`** (новый; `StubSocket implements PageSocket` — журнал `sent`, `closed`, сохранённые `events`):
   - первое `hello` — `ok`, контекст из него;
   - `closed` до `hello` — `refused`;
   - первым не `hello` или мусор — `refused` и сокет закрыт;
   - после `hello`:
     - сообщения по схеме — обработчику по порядку;
     - строка длиннее `MAX_SERVER_TEXT` — не доставлена, сокет закрыт, `onBreak` один раз; ровно на пределе — доставлена;
     - нестрока (`new Uint8Array`) и не JSON — обрыв;
     - `closed(1006)` — `onBreak` один раз;
     - `end.close()` — сокет закрыт, `onBreak` один раз, поздний `closed` второго не даёт;
     - `send` после закрытия — `sent` не растёт;
     - `send` — ровно `JSON.stringify(message)`.
7. **`W/page-socket.test.ts`** (новый, настоящий сокет Bun).
   - **Мир:**
     - `ExampleApp`, `UiServer`, `UiNotifier` с `host.delivery`, `PageHost` (`tokens` tA → A, tB → B), `PageSockets`, `PageGate({ origins: ['http://localhost:1'], cookie: 'dmg_page' })`;
     - `Bun.serve` на `127.0.0.1:0` по решению 9. Обработчик `close` после `await sockets.close(ws)` разрешает промис из очереди `serverClosed`;
     - клиент — `new WebSocket(url, { headers: { Origin, Cookie } })` → `new PageBrowserSocket(ws)` → `PageSocketEnd.connect` → `PageClient` с `examplePageViews`, `examplePageRoutes`;
     - `afterEach` — `server.stop(true)`.
   - **Ожидание — только событиями:**
     - `until(client.source(region), predicate)` — промис по `subscribe`;
     - `serverClosed`;
     - промис `onBreak`;
     - сырые кадры — промис на `onmessage`.
   - Тесты:
     - A `route('/')` — `main` `ready`, создание задачи — в логе операций `caller.subjectId === A`;
     - чужой `Origin` и без `Origin` — `connect` → `refused`, `delivery.connections(A) === 0`; неизвестный токен — `refused`;
     - **событие одного перечитывает экран другого:** A назначает задачу на B (сценарий `page-story` шаг 6) — у B экран, подписанный на назначение, доходит до ревизии 2 (`until`);
     - **чужой не перечитывается:** A создаёт свою задачу; после `bus.delivered()` у B-сырого (`watch` на свой список) ответ на свой `call` пришёл раньше любого `signal`. Порядок кадров одного соединения делает ответ границей: сигнал, если бы был отправлен, пришёл бы раньше;
     - **обрыв освобождает:** клиент A закрыл — после `serverClosed` `delivery.connections(A) === 0`, а событие A не бросает. Восемь соединений A открыты, девятое `refused`, одно закрыто, следующее принято;
     - **остановка сервера** — `onBreak` клиента один раз, ожидающий вызов отказан;
     - **кадр клиента длиннее `MAX_CLIENT_TEXT`** сырым `ws.send` — `refused: too-large`, следующий `call` получил `result`;
     - **лог:** токен-страж, `Origin` и страж во входе не встречаются в `JSON.stringify(logger.records)`.
8. **Сборки `PageHost` под новую форму** (`tokens` async, `callers`, `places`): `W/page-refusals.test.ts:77-83` и `BrokenServer` (пуш строкой), `W/page-assembly.test.ts:66-73`, `testing/page-story.test.ts:84-90`, `acceptance/channels-story.test.ts:169-175` (переменная `places` уже есть, `:53-55`). Сценарии не меняются.
9. **`checks/package-manifest.web-ui.test.ts`:**
   - `WEB_UI` (`:16-30`) + `PageBrowserSocket`, `PageGate`, `PageSocketEnd`, `PageSockets` — 17 имён;
   - «не экспортируются» (`:45-55`) + `PageOutbox`, `PageFrames`;
   - тип `PagePlace` в импорте типов не появляется.
10. **Стражи, не red:** `checks/browser-globals.test.ts` уже ловит `Bun.serve` в `web-ui/src` (`:244-250`) и `WebSocket` в `server/` (`:92-95`) — правок нет; проверить, что новые файлы под сканером дают ноль.

Итог red: около 65 новых тестов. Красные по существу: нет модулей `page-frames`, `page-outbox`, `page-sockets`, `page-gate`, `page-socket-end`, `page-browser-socket`, нет предела сервера, `push` строкой, `places` и `callers`, промиса обработчика.

### Автор (`general-purpose`; выжимка правил — в промпте)

Две части разделимы по файлам, кроме `server/page-host.ts` и `server/page-server.types.ts` — их правят обе. Поэтому строго по порядку: часть 1, затем часть 2. Гейт — после части 2: тесты `page-host`, `page-story`, приёмочный и `page-socket.test.ts` ждут новую форму `PageHostSpec` и `PageGate`. После части 1 зелёными должны быть `page-wire`, `page-outbox`, `page-sockets`, `page-socket-end`.

**Часть 1. Порт соединения, пределы, освобождение при обрыве.**

1. `wire/page-wire.const.ts`: удалить `QUIET_TURNS`; добавить `MAX_SERVER_TEXT = 1024 * 1024` и `PAGE_CLOSE = { refused: 4403, protocol: 4400 } as const` (JSDoc: единицы — символы, коды — диапазон приложения 4000–4999).
2. `wire/page-frames.ts` — `class PageFrames` со `static server(text: string): Result<ServerMessage, PageRefusal>`: длина, `JSON.parse`, `ServerMessage`. Перенести сюда `PageWire.parse` (`page-wire.ts:175-185`).
3. `wire/page-wire.types.ts`:
   - `PageServerPort.connect(token, push: (text: string) => void)`;
   - `ClientEnd.onMessage(handler: (message: ServerMessage) => Promise<void> | void)`;
   - JSDoc обоих.
4. `wire/page-wire.ts`:
   - `fromServer(text)` пишет в журнал как есть;
   - рукопожатие и `deliver` — через `PageFrames.server`; длиннее предела — ошибка «сообщение сервера длиннее предела», обрыв;
   - `deliver` — `await Promise.all` по обработчикам (работа в `track`);
   - удалить `quiet()`; `settled()` — цикл по `running` до пустоты, затем первая ошибка;
   - JSDoc класса и `settled` — без «ходов» (CODE-04: почему нет тупика — `@see` на тест).
5. `server/page-outbox.ts` — `class PageOutbox`: `constructor(spec: { send: (text: string) => void; logger: PageLogger; source: string })`, `push(message: ServerMessage): void` по решению 2; `warnOnce` по виду. Тип спецификации — в `page-server.types.ts`.
6. `server/page-host.ts` (часть 1): в `connect` — `const outbox = new PageOutbox({ send: push, logger, source: PAGE_CHANNEL })`; `PageConnection` и `hello` получают `outbox.push` (форма `PageConnectionSpec.push` прежняя).
7. `server/page-server.types.ts` (часть 1): `PageServerSocket`, `PageAdmission`, `PageSocketsSpec = { host: PageServerPort; logger: PageLogger }`, внутренний `SocketState`.
8. `server/page-sockets.ts` — `class PageSockets`: `constructor(spec: PageSocketsSpec)`, `open(socket): Promise<void>`, `message(socket, data: string | Uint8Array): void`, `close(socket): Promise<void>` по решению 3. JSDoc — допущения: таймеров нет, кадр до `hello` — нарушение протокола, без `this` от сервера сокетов (зови лямбдами).
9. `client/page-socket.types.ts` — `PageSocket`, `PageSocketEvents`. `client/page-socket-end.ts` — `class PageSocketEnd`, `static connect(socket)`, внутренний конец `ClientEnd` по решению 4; разбор — `PageFrames.server`. `client/page-browser-socket.ts` — `class PageBrowserSocket implements PageSocket`.
10. `client/page-client.ts`: `spec.end.onMessage((m) => this.receive(m))`; `receive` возвращает `Promise<void>` — после разбора `this.idle()`; `private idle()` — `Promise.allSettled` по `regions.instance('main' | 'side')?.settled()`, затем `undefined`.
11. `index.ts`: экспорт `PageSockets`, `PageSocketEnd`, `PageBrowserSocket` и типов `PageServerSocket`, `PageAdmission`, `PageSocketsSpec`, `PageSocket`, `PageSocketEvents`; шапка (`:1-6`) — плюс мост сокета и конец сокета, внутренние `PageOutbox` и `PageFrames`.
12. Документы части 1: `D-UI-71`, правка гайда §6 и §11, удаление DEBT-UI-7 и DEBT-UI-8.

**Часть 2. Личность по токену, место личности, проверка источника.**

1. `server/page-server.types.ts`:
   - `PageHostSpec` — `tokens: (token: string) => Promise<string | undefined>`, `callers: RecipientCallers<U>`, `places: PersonPlaces`; убрать `identities`, `place`, тип `PagePlace`;
   - `PageGateSpec`, `PageHeaders`, `PageGateRefusal`.
2. `server/page-host.ts`:
   - `connect` — `await tokens` в `try`: бросок → `error` фиксированным текстом и `refused`;
   - `context(uuid)` — `RenderContexts` (вход `dmg-ui/server`) с `try` так же;
   - убрать `DEFAULT_PLACE` и реэкспорт `PagePlace`;
   - `source(uuid)` — по `spec.callers`;
   - JSDoc класса — место из `PersonPlaces` (D-UI-41), допущение об отзыве токена.
3. `server/page-gate.ts` — `class PageGate` по решению 6: разбор `Cookie` — частный статический метод, `Origin` — точное `includes`. Без лога.
4. `index.ts`: + `PageGate`, типы `PageGateSpec`, `PageHeaders`, `PageGateRefusal`; − `PagePlace`.
5. Документы части 2: `D-UI-72`, `D-UI-73`, хвосты у `D-UI-33`, `D-UI-41`, `D-UI-69`, гайд §6 (личность) и §7, README.
6. `bun run format`, затем `bun run check` — весь, не только `web-ui`.

## Было → станет

### Файлы

| Было | Станет | Что |
|---|---|---|
| `W/wire/page-wire.const.ts` (`QUIET_TURNS`, `MAX_CLIENT_TEXT`) | тот же | − `QUIET_TURNS`; + `MAX_SERVER_TEXT`, `PAGE_CLOSE` |
| `PageWire.parse` (`page-wire.ts:175-185`) | `W/wire/page-frames.ts` | `PageFrames.server` с пределом |
| `W/wire/page-wire.ts` | тот же | пуш строкой; промис обработчика; без `quiet()` |
| `W/wire/page-wire.types.ts` | тот же | `push: (text) => void`; обработчик `→ Promise<void> \| void` |
| — | `W/server/page-outbox.ts` + тест | предел «сервер → клиент» |
| — | `W/server/page-sockets.ts` + тест | мост сокета к порту |
| — | `W/server/page-gate.ts` + тест | `Origin` и cookie до открытия |
| `W/server/page-host.ts` | тот же | `PageOutbox`; `RenderContexts`; − `DEFAULT_PLACE` |
| `W/server/page-server.types.ts` | тот же | новая `PageHostSpec`; − `PagePlace`; типы моста и ворот |
| — | `W/client/page-socket.types.ts`, `page-socket-end.ts` + тест, `page-browser-socket.ts` | клиентский конец поверх сокета |
| `W/client/page-client.ts:137, :421` | тот же | `receive` → `Promise<void>` (`idle()`) |
| — | `W/page-socket.test.ts` | сквозной тест на настоящем сокете Bun |

### Типы и классы

| Было | Станет |
|---|---|
| `PageServerPort.connect(token, push: (message: ServerMessage) => void)` | `connect(token, push: (text: string) => void)` |
| `ClientEnd.onMessage(handler: (m) => void)` | `onMessage(handler: (m) => Promise<void> \| void)` |
| `PageWire.settled()` — тишина за `QUIET_TURNS` ходов | `settled()` — пусто множество работы, включая промисы обработчиков |
| `PageHostSpec { tokens: (t) => string \| undefined; identities: (uuid) => RecipientCallers<U>; place?: PagePlace }` | `PageHostSpec { tokens: (t) => Promise<string \| undefined>; callers: RecipientCallers<U>; places: PersonPlaces }` |
| `PagePlace`, `DEFAULT_PLACE` (`ru-RU`, `Asia/Oral`) | `Place` (`dmg-ui`), `PersonPlaces` и `RenderContexts` (`dmg-ui/server`) |
| — | `PageSockets`, `PageServerSocket`, `PageAdmission`, `PageSocketsSpec` |
| — | `PageGate`, `PageGateSpec`, `PageHeaders`, `PageGateRefusal` |
| — | `PageSocketEnd`, `PageSocket`, `PageSocketEvents`, `PageBrowserSocket` |
| — | `PageOutbox`, `PageFrames` (внутренние) |
| `ServerMessage`, `ClientMessage`, `ServerLink`, `UiSession`, `RenderContexts` | **без изменений** |

### Пределы — по тесту на каждый

| Предел | Где | Тест |
|---|---|---|
| Кадр клиент → сервер, 64 Ки символов | `PageConnection.parse` | есть: `page-host.test.ts:306, :318`; клиент до отправки — `wire-ports.test.ts:108`; новый — на настоящем сокете |
| Кадр сервер → клиент, 1 Ми символов | `PageOutbox` (сервер), `PageFrames` (клиент) | новые: `page-outbox`, `page-wire`, `page-socket-end`, `page-host` (уведомление) |
| Одновременные вызовы, 16 | `PageConnection.call` | есть: `page-host.test.ts:329, :355` |
| Подписки, 64 | `PageConnection.watch` | есть: `page-host.test.ts:484, :497` |
| Соединения на личность, 8 | `PageHost.connect` | есть: `page-host.test.ts:372`; новый — освобождение закрытием сокета |
| Кадр до `hello` | `PageSockets.message` | новый: `page-sockets` |
| Двоичный кадр | `PageSockets.message` | новый: `page-sockets` |

## Зоны

Новые файлы — в существующих зонах (`checks/core-import-scanner.ts:118-153`), правок сканеров нет.

- **`server/`:**
  - импорты — `dmg-ui/server` (`RenderContexts`, `PersonPlaces`, `RecipientCallers`), `dmg-core` (`Result`, `CoreErrors`), `../wire/*`;
  - `Bun`, `process` запрещены (ENV-зона);
  - слова `WebSocket`, `addEventListener`, `location.origin` даже в комментариях — нарушение.
- **`client/`:** `WebSocket` как тип параметра `PageBrowserSocket` разрешён; `../wire/*` разрешён; `server/` — нет.
- **`wire/`:** только свои файлы; `PageFrames` знает схемы и константы.
- **Тесты (`.test.ts`):** вне зон; `Bun.serve`, `WebSocket`, `bun:test` разрешены.
- **`testing/`:** без изменений, помощников с `Bun` нет.
- **Направления пакетов:** без изменений (`web-ui → core`).

## Сохраняемое поведение

- **Сообщения провода не меняются:** перечень и схемы прежние (`page-messages.types.ts`, `page-messages.ts`), лишних полей нет. `refused` для двоичного кадра — уже существующее сообщение.
- **Приёмочный `acceptance/channels-story.test.ts`:** меняется только сборка `PageHost` (`:169-175`: `tokens` async, `callers`, `places`), сценарий и сравнение исходов — нет. `wire.settled()` после `bus.delivered()` (`:200-201`) по-прежнему дожидается перечитывания — уже по промису обработчика.
- **`chat-ui`, `tg-bot`, `examples/`, `packages/core` — без правок**, их тесты — прежнее число.
- **Снимки:** 20, без `obsolete`; представления и `PageRenderer` не трогаются.
- **Пределы и тексты:** прежние числа, `warn` раз на соединение, тексты отказов, `OPERATION_NOT_FOUND` с `module`/`uc`.
- **Контекст `hello`:** в тестах — то же значение, что раньше давал `DEFAULT_PLACE`, но из порта `places`. Для сборщиков без места — бросок типов (поле обязательно).
- **Тесты, закрепляющие состав и форму (упадут, правятся в этой фазе, все в этом репо):**
  - `checks/package-manifest.web-ui.test.ts:16-30, :45-55` — точные списки входа;
  - `W/wire/page-wire.test.ts:11, :193` — `QUIET_TURNS`; `:59-95` — заглушка сервера с объектами;
  - `W/server/page-host.test.ts:44-71, :74-86, :142-169` — форма `world`, `Pushed`, контекст по умолчанию;
  - `W/page-refusals.test.ts:77-83` и `BrokenServer`, `W/page-assembly.test.ts:66-73`, `testing/page-story.test.ts:84-90`, `acceptance/channels-story.test.ts:169-175` — сборка `PageHost`;
  - `checks/docs-links.test.ts` — ссылки гайда на новые файлы;
  - `checks/track-references.test.ts`, `checks/rule-catalog.test.ts:222` — `D-UI-71…73` в `decisions.md` до первого упоминания в коде.
- **Не упадут, проверено:**
  - `checks/browser-globals.test.ts` и `network-globals.test.ts` (новые файлы в разрешённых местах);
  - `core-import-scanner*.test.ts` (зоны прежние);
  - `channel-word-scanner.web-ui.test.ts` (новых запретных слов нет);
  - тесты `StubEnd` в `client/*.test.ts`: метод с обработчиком `(m) => void` совместим по бивариантности методов.
- **Лишние тесты (TST-08):** кандидатов нет.
  - Тесты предела на `page-outbox` и `page-socket-end` — разные стороны.
  - Сквозной на сокете проверяет привязку и освобождение, которых модульные не видят.
  - Тест `QUIET_TURNS − 1` заменяется, а не копируется.

## Внешние зависимости

- **Ядро — публичные входы:**
  - `dmg-ui`: `Place`, `RenderContext`;
  - `dmg-ui/server`: `RenderContexts`, `PersonPlaces`, `RecipientCallers`, `UiServer`, `UiSession`, `CallerSource`, `RenderFlags`;
  - тестовые входы — как раньше.
- **Опора:** D-UI-41 (место), D-UI-28 (приём вызова), D-UI-33 (провод, токен, `hello`), D-UI-49 (`settled()`), D-UI-24 (доставка).
- **Bun** — только в тестах: `Bun.serve` на `127.0.0.1:0`, клиентский `WebSocket` с `headers` (поведение проверено пробником, расхождение 9).
- **Платформа** `dmg-core ^0.6.2` и `valibot` — без изменений. Устанавливаемых зависимостей не прибавляется; `tsconfig.json` без DOM.

## Открытые вопросы

### Нурболату

Вопрос 1 — к Ф4, Ф3 не блокирует. Вопрос 2 — Ф3, red-тесты порта не блокирует: от ответа зависит один класс `PageGate` и его тесты, они пишутся по рекомендации A.

**Ответ (2026-11-18).** Вопросы заданы пачкой через herald (`q_vcm46gssap`); за 3 минуты ответа нет, по обоим принят рекомендованный вариант A — решением по таймауту (откат дешёвый, без данных и выкатки). Запись — `summary.md`, «Стратегические решения, принятые без ответа». Поздний ответ переигрывает: вопрос 2 — `PageGate` и его тесты; вопрос 1 — бриф Ф4 и представления примера.

**Вопрос 1. Что видит человек, когда пропала связь с сервером.**
- **Ситуация.** Человек открыл в браузере список задач и карточку. Пропал интернет или перезапускается сервер. Вкладка переподключится сама — через секунды, иногда дольше. Пока связи нет, нажатия до сервера не дойдут, а данные на экране могут устареть.
- **Для кого важно:**
  - пользователь — не потерять из виду данные и набранное в форме, не нажимать впустую;
  - программист (автор представлений) — что обязан уметь показ;
  - платформа — одно правило и для будущего фреймворка.

  Мессенджеров не касается.
- **A (рекомендую): экран остаётся, сверху пометка «Нет связи — переподключаемся», кнопки действий отключены.** После переподключения экран перечитывается, пометка исчезает. Человек продолжает читать, набранное в форме не теряется. Цена: представление умеет отключать действия по признаку «нет связи» — признак в контракте уже заложен. Переиграть — дёшево, только представление.
- **B: вместо экрана — сообщение «Нет связи», экран возвращается после переподключения.** Показ проще. Но данные пропадают из виду, набранное в форме теряется, при частых коротких обрывах страница мигает. Переиграть — дёшево.
- **C: экран остаётся без пометки, действия доступны; нажатие без связи даёт отказ «Нет связи, повторите».** Кода меньше всего. Но об обрыве человек узнаёт только по отказу и может не понять, что данные устарели. Переиграть — дёшево.
- **Почему A:** человек сохраняет картину и то, что начал вводить, а ошибочных нажатий нет.
- **Блокирует ли:** нет. Соединение и сигнал обрыва в Ф3 одинаковы при любом варианте; ответ нужен к брифу Ф4 и к представлениям примера Ф10.

**Вопрос 2. Как браузер передаёт серверу «пропуск» человека.**
- **Ситуация.** Страница держит с сервером одно постоянное соединение, и сервер по нему узнаёт, кто работает. Обычный заголовок с пропуском к такому соединению браузер добавить не даёт.

  В срезе человек выбирается в примере вручную. Позже в школе будет вход по паролю, и выбор здесь задаёт, как он ляжет.

  При любом варианте сервер проверяет, что соединение открыла наша страница, а не чужой сайт.
- **Для кого важно:**
  - пользователь — чтобы вход нельзя было украсть, если на страницу попадёт чужой скрипт;
  - программист — сколько кода на клиенте и сервере;
  - devops — домены, HTTPS, что оседает в логах прокси;
  - ты на ручной проверке примера — две вкладки двух людей в одном браузере.
- **A (рекомендую): пропуск в cookie, недоступной скриптам страницы, плюс проверка источника.**
  - Скрипт страницы пропуска не видит — украсть нечем.
  - Будущий вход по паролю просто выставит cookie ответом сервера, клиент не меняется.
  - Цена: страница и соединение — на одном домене. Cookie одна на браузер, поэтому вторую личность в примере открывают на втором адресе (`localhost` и `127.0.0.1`) или в приватном окне.
  - Переиграть — дёшево до школы: один класс чтения запроса и его тесты.
- **B: пропуск в служебном поле соединения (подпротокол); хранит его скрипт страницы, у каждой вкладки свой.**
  - Две личности в двух вкладках — просто; домены любые.
  - Но пропуск доступен любому скрипту на странице, и часть прокси пишет это поле в логи.
  - Переиграть — дёшево.
- **C: одноразовый билет.** Страница обычным запросом получает билет на несколько секунд и кладёт его в адрес соединения.
  - Самый гибкий вариант: соединение может жить на другом домене.
  - Но кода больше всего: хранилище билетов, срок жизни, часы. Для среза избыточно.
  - Переиграть — средне.
- **Отвергнуто без вопроса:** пропуск прямо в адресе соединения (оседает в логах и истории), пропуск первым сообщением (новое сообщение провода и окно, когда личность ещё не известна).
- **Почему A:** самый защищённый вариант без лишнего кода, и он сразу совпадает с будущим входом по паролю. Неудобство ручной проверки — одна строка в чек-листе.
- **Блокирует ли:** red-тесты порта, моста и личности — нет: сервер получает пропуск и источник уже извлечёнными. Тесты `PageGate` пишутся по A; при другом ответе меняются он и его тесты, решение `D-UI-72`.

### Для orchestrator — в `summary.md`, «решено без вопроса»

1. **Как сервер передаёт сообщения в порт.**
   - Варианты: строки или объекты.
   - Выбрано: строки — одна сериализация, предел меряется на отправленном.
   - Переиграть — дёшево: заглушки тестов.
2. **Как определить простой провода в памяти.**
   - Варианты: промис обработчика; `PageClient.settled()` с циклом в тестах; больший запас ходов.
   - Выбрано: промис обработчика — детерминированно, без правок 18 вызовов `settled()`.
   - Переиграть — дёшево.
3. **Предел «сервер → клиент».**
   - Выбрано: 1 Ми символов. Длинный `result` → `SERVER_INTERNAL` с тем же `id`, длинное уведомление отбрасывается с `warn`; клиент длинное не разбирает и рвёт соединение.
   - Переиграть — одна константа.
4. **Кадр до `hello`.**
   - Варианты: закрыть соединение или копить в очереди с пределом.
   - Выбрано: закрыть (`4400`) — честный клиент так не делает, очередь — лишнее состояние.
   - Переиграть — дёшево.
5. **Двоичный кадр.**
   - Выбрано: `refused: malformed`, соединение живо — как мусор (ERR-01).
   - Переиграть — дёшево.
6. **Где привязка к Bun.**
   - Выбрано: только тесты и пример; пакет даёт структурный тип сокета, вход `testing` не растёт.
   - Переиграть: помощник в `testing/` — средне.
7. **Где адаптер сокета браузера.**
   - Выбрано: `PageBrowserSocket` в пакете, его покрывает тест на настоящем сокете.
   - Переиграть — дёшево.
8. **Место по умолчанию.**
   - Выбрано: обязательный `places`, без умолчания: `Asia/Oral` — город проекта в платформе.
   - Переиграть — дёшево.
9. **Форма порта личности.**
   - Выбрано: `tokens` асинхронный, `identities` → `callers` — как у мессенджеров и `RenderContexts`.
   - Переиграть — дёшево: пять сборок.
10. **Сбой порта личности или места.**
    - Выбрано: бросок `tokens` или `places` → `refused` и `error` (ERR-07).
    - Переиграть — дёшево.
11. **Проверка `Origin`.**
    - Выбрано: точное совпадение, без заголовка — отказ, до открытия соединения.
    - Переиграть — дёшево.
12. **Записи долга DEBT-UI-7 и DEBT-UI-8.**
    - Выбрано: удалить в Ф3, а не в Ф11 — после фазы записи стали бы неверными.
    - Переиграть — вернуть записи.
13. **Отзыв токена при открытом соединении.**
    - Выбрано: новой записи долга нет; допущение «отзыв токена не рвёт соединение» — в `D-UI-72`, триггер — вход и выход в школе.
14. **Коды закрытия.**
    - Выбрано: `4403` — отказ, `4400` — протокол; используются только внутри пакета.
    - Переиграть — дёшево.

### Для аудитора (`dmg-security-auditor`)

- Проверка `Origin` и чтение cookie: точность сравнения, повтор имени, пустые значения.
- Отсечение отправки после закрытия; гонка «закрытие во время `connect`».
- Предел кадра в обе стороны.
- Лог и след без пропуска, `Origin`, входа и адреса.
- Граница «данных клиента» в логе ядра: `module`, `uc`, `correlationId` до 256 символов (расхождение 11) — допустимо ли как идентификаторы.
- Для привязки Ф10: `maxPayloadLength` не меньше `3 × MAX_CLIENT_TEXT` байт (до 3 байт UTF-8 на символ), чтобы решал предел пакета; `closeOnBackpressureLimit: true`; флаги cookie `HttpOnly; SameSite=Strict; Path=/` (+ `Secure` под HTTPS); токен — случайный, не `uuid`.

## Правила

- **Пакет:**
  - опора — `D-UI-5` (контракт не заморожен), `D-UI-24`, `D-UI-28`, `D-UI-33`, `D-UI-41`, `D-UI-49`;
  - новые — `D-UI-71`, `D-UI-72`, `D-UI-73`;
  - уточняются — `D-UI-33`, `D-UI-41`, `D-UI-69`, `D-UI-70` не затрагивается;
  - правила графа `PG-01`, `PG-02` не затрагиваются.
- **Платформа:**
  - CODE-01 (`*.types.ts`, `*.const.ts`);
  - CODE-02;
  - CODE-04 (почему нет тупика в `settled`, почему кадр до `hello` закрывает соединение, единицы предела — комментарием с причиной; JSDoc до 6 строк, длиннее — `@see` на тест);
  - ERR-01 (внешний вход не бросает: кадры, заголовки, токен);
  - ERR-06 (неизвестный вид в `switch` — бросок);
  - ERR-07 (`warn` и `error` без данных клиента; сбой порта не замалчивается);
  - ARC-09 (нет `Bun` и `process` в коде пакета — `BrowserGlobalScanner`);
  - TST-04 (без таймеров: промисы событий);
  - TST-06;
  - TST-07 (зоны);
  - TST-08 (тест ходов заменяется, не копируется);
  - TST-09 (сквозная сторис страницы остаётся одна; тест сокета — не вторая сторис, а проверка привязки и освобождения).

## Документы

Всё — в этом репо. Проверяют `docs-links`, `track-references`, `rule-catalog`.

| Документ | Что |
|---|---|
| `docs/decisions.md`, «Пакет web-ui» | **D-UI-71. Провод страничного канала на сокете: строки в порту сервера, мост `PageSockets`, конец `PageSocketEnd`, пределы в обе стороны, освобождение при закрытии, простой без счёта ходов.** Состав: `PageServerPort.connect(token, push: text)`; `PageServerSocket` структурно совместим с сокетом Bun, привязка к `Bun.serve` — у приложения (лямбды `open/message/close`); кадр до `hello` — закрытие `4400`, двоичный — `refused`, отказ соединения — `4403`; закрытие освобождает доставку, подписки и сессию, в том числе во время `connect`; `MAX_SERVER_TEXT` 1 Ми символов: длинный `result` → `SERVER_INTERNAL`, уведомление отбрасывается, клиент длинное не разбирает; `PageSocketEnd` отличает отказ до `hello` от обрыва, `onBreak` — один раз; `PageBrowserSocket`; `PageWire.settled()` ждёт промисы обработчиков (`ClientEnd.onMessage` → `Promise<void> \| void`), `QUIET_TURNS` снят. *Почему:* сервер без глобалов среды, предел — на отправленной строке, детерминированный простой. *Отвергнуто:* объекты в порту, очередь кадров до `hello`, привязка Bun в пакете, `PageClient.settled()` с циклом. *Переиграть:* по решениям брифа 1–5, 9 |
| там же | **D-UI-72. Личность страничного канала: пропуск в cookie, источник — белый список, место — `PersonPlaces`.** `PageGate.admit(headers)` до открытия: `Origin` — точное совпадение, cookie — одно вхождение, `PageId`; отказ — `403` у привязки. `PageHostSpec`: `tokens` асинхронный, `callers`, `places` обязательны; контекст `hello` — `RenderContexts`; сбой порта — `refused` и `error`. Личность — на соединение; смена личности — новое соединение (форма — отдельной записью); отзыв токена открытое соединение не рвёт (триггер — вход и выход у потребителя). *Почему:* скрипт страницы пропуска не видит, будущий вход по паролю ставит cookie ответом сервера; место — свойство человека (D-UI-41), умолчание города в платформе — утечка проекта. *Отвергнуто:* подпротокол, билет, пропуск в адресе, сообщение `auth`. *Переиграть:* `PageGate` и его тесты |
| там же | **D-UI-73. Приём вызова UC страничного канала и HTTP-приём `dmg-core`: что уйдёт в платформу.** По решению брифа 11. Без реализации |
| `docs/decisions.md`, хвосты | `D-UI-33`: «*Уточнено D-UI-71, D-UI-72: провод на сокете, пропуск и источник.*»; `D-UI-41`: «*Страничный канал — D-UI-72.*»; `D-UI-69`: «*Уточнено D-UI-71: `QUIET_TURNS` снят.*» |
| `docs/guides/channel-package.md` | §6 `:168` — личность: `PageGate` до открытия, `PageHost.connect(token, push)` с асинхронным `tokens`, `callers`, `places` через `RenderContexts`; §6 `:169` — пределы: + кадр сервера 1 Ми символов, кадр до `hello`, двоичный кадр, коды закрытия, освобождение на закрытии; новый пункт «Привязка к серверу сокетов» — лямбды, `maxPayloadLength`, без глобалов в пакете; §7 `:192` — пункт про web: пропуск в cookie недоступен скрипту, `Origin` обязателен, токен и `Origin` в лог не идут; §11 `:235` — простой `PageWire.settled()` по промисам обработчиков; новый пункт — тест на настоящем сокете (порт `0`, ожидание событиями, граница «ответ на свой вызов»); `:239` — + чужой `Origin`, кадр сервера длиннее предела |
| `README.md:53` | `dmg-ui/web-ui`: плюс «мост сокета `PageSockets`, ворота `PageGate`, конец сокета `PageSocketEnd` и адаптер `PageBrowserSocket`» |
| `debt.md` | удалить DEBT-UI-7 (`:43-46`) и DEBT-UI-8 (`:48-51`); «Последний выданный ID» — `DEBT-UI-29` без изменений |
| `docs/reference/rules.md` | не затронуто, потому что зоны и сканеры не меняются, правил графа нет |
| `llms.txt` | не затронуто, потому что число и имена входов прежние, имена страничного канала там не перечислены |
| `docs/guides/messenger-package.md`, `telegram.md`, `story-screen-notification.md` | не затронуто, потому что страничных путей и контракта ядра в них нет |

## Критерии приёмки

- `bun run check` зелёный; тестов ≥ 2856 + прирост red (около 65), снимков 20, без `obsolete`.
- `git diff --stat ffee4a7 -- packages/core packages/chat-ui packages/tg-bot examples` — пусто; `git diff ffee4a7 -- acceptance` — только строки сборки `PageHost`.
- `grep -rnE "QUIET_TURNS|quiet\(" packages` — пусто; `grep -rnE "PagePlace|DEFAULT_PLACE|Asia/Oral" packages/web-ui/src --include=*.ts --exclude=*.test.ts` — пусто.
- В `packages/web-ui/src/` вне `.test.ts` нет `Bun` и `process`, вне `client/` — глобалов браузера (сканер — ноль).
- Тест на каждый предел таблицы «Пределы» зелёный, в том числе новые: кадр сервера (обе стороны), кадр до `hello`, двоичный кадр.
- Обрыв на настоящем сокете: после закрытия клиента `delivery.connections(A) === 0`; место соединения освобождено (девятое отказано, после закрытия — принято); остановка сервера даёт `onBreak` один раз и отказ ожидающего вызова.
- Личность: чужой `Origin`, без `Origin`, неизвестный токен — `refused`; действия A записаны от A; место — из `PersonPlaces` по uuid токена.
- Событие A перечитывает открытый экран B; своё событие A экран B не перечитывает — граница «ответ на свой вызов».
- В новых тестах нет `setTimeout`, `setInterval`, `Bun.sleep` (`grep` по новым файлам — пусто).
- Лог: страж-токен, `Origin` и страж во входе не встречаются в записях логгера.
- `Object.keys(await import('dmg-ui/web-ui')).sort()` — 17 имён (прежние 13 + `PageBrowserSocket`, `PageGate`, `PageSocketEnd`, `PageSockets`); `PageOutbox`, `PageFrames`, `PageConnection` не экспортируются.
- `D-UI-71`, `D-UI-72`, `D-UI-73` описаны, хвосты у `D-UI-33`, `D-UI-41`, `D-UI-69` есть; DEBT-UI-7 и DEBT-UI-8 удалены; `docs-links`, `track-references`, `rule-catalog` зелёные; в коде и документах пакета нет слов трека.

## Отчёты

### Red-тесты — `dmg-test-designer` (Opus, 2026-11-18)

Прод-код не тронут, коммита нет. Проверено orchestrator: `git status` — только тесты (7 изменённых, 5 новых); `bun test` — 2789 pass, 13 fail, 7 незагружаемых файлов; таймеров в новых тестах нет; дифф ядра, мессенджеров и примеров пуст.

#### Сделано

`W = packages/web-ui/src`; в скобках — число тестов после реализации.

- **Новые:** `W/server/page-outbox.test.ts` (8), `W/server/page-gate.test.ts` (20), `W/server/page-sockets.test.ts` (12), `W/client/page-socket-end.test.ts` (18), `W/page-socket.test.ts` (11, настоящий сокет Bun).
- **Изменённые:**
  - `W/wire/page-wire.test.ts` (28, +3), `W/server/page-host.test.ts` (41, +5);
  - сборки `PageHost` без смены сценариев: `W/page-refusals.test.ts` (`BrokenServer` пушит строки), `W/page-assembly.test.ts`, `testing/page-story.test.ts`, `acceptance/channels-story.test.ts` (`:172-174`);
  - `checks/package-manifest.web-ui.test.ts`.
- **Итог:** +77 тестов, после реализации — 2933. Тесты сверены на черновой реализации вне репо (`bun test` — 2933 pass, `tsc` чисто); она не образец.
- **Красные по существу:**
  - не загружаются 7 файлов: `page-wire`, `page-host` (нет `MAX_SERVER_TEXT`), `page-outbox`, `page-gate`, `page-sockets`, `page-socket-end`, `page-socket` (нет модулей);
  - 6 тестов в 4 файлах: `page-refusals` (2), `page-story` (1), `channels-story` (2) — `this.spec.identities is not a function` и `hello` строкой; `package-manifest.web-ui` (1) — нет четырёх новых имён.
- **Стражи, зелёные сразу:** `browser-globals` (110), `track-references` (38), `rule-catalog` (25), `network-globals` (17).

#### API, которое задают тесты (уточнения к брифу)

1. **Обработчик без промиса** ждёт 50 ходов, а не 5: сам `settled()` тратит 5–9 ходов, с 5 тест красный и на верной реализации. На старом коде 50 < 100 — красный.
2. **`PageOutbox`:**
   - замена длинного `result` — точная строка `JSON.stringify({ kind: 'result', id, result: err(ErrorDef.serialize(CoreErrors.SERVER_INTERNAL.make())) })`;
   - тексты `warn` для `result` и `notification` разные, по одному на вид;
   - длинный `hello` отбрасывается с `warn`;
   - источник `warn` и `error` — `PAGE_CHANNEL`.
3. **`PageSockets`:**
   - `connect` хоста отклонился — `open` разрешается, сокет закрыт один раз, один `error` без текста броска;
   - кадры после связи уходят в `receive` синхронно;
   - двоичный кадр — в сокет ровно `{"kind":"refused","reason":"malformed"}`;
   - после `close` кадр и пуш ничего не делают: ни `warn`, ни закрытия;
   - `close` сокета, который мост не открывал, — без действия;
   - коды закрытия в тестах — числа `4403` и `4400`.
4. **`PageSocketEnd`:**
   - `connect` зовёт `socket.listen` синхронно;
   - после `hello` сообщения доставляются синхронно в событии `message`;
   - `hello` не по схеме или двоичный кадр первым — `refused`, сокет закрыт;
   - после обрыва из-за плохого кадра ничего не доставляется, позднее `closed` второго `onBreak` не даёт.
5. **`PageGate`:**
   - пустое значение cookie — `token`; имя — часть другого (`xdmg_page`, `dmg_page_old`) — не считается;
   - `Origin` со слешем в конце или поддомен — `origin`;
   - чужой `Origin` без пропуска — `origin` (источник первым);
   - `PageHeaders` — любой объект с `get`; пустой список источников — бросок в конструкторе.
6. **`PageHost`:**
   - `places` спрашивается один раз по uuid токена, след — `channel: { name: PAGE_CHANNEL }`;
   - бросок `tokens` или `places` — ровно один `error` с источником `PAGE_CHANNEL`, `connections(A) === 0`.
7. **Состав входа:**
   - тип-кортеж `WebUiSocketTypes`: из `dmg-ui/web-ui` выходят типы `PageServerSocket`, `PageAdmission`, `PageSocketsSpec`, `PageSocket`, `PageSocketEvents`, `PageGateSpec`, `PageHeaders`, `PageGateRefusal`;
   - тест «не экспортируются» — «…сервера и провода», в списке `PageOutbox` и `PageFrames`.

#### Нюансы для автора

- Остановка сервера проверяется на `submit` после загрузки экрана, а не на `route`: загрузка кода могла бы отправить вызов уже после обрыва. Пробник Bun 1.4.4: `stop(true)` до обработки кадра даёт клиенту закрытие `1001`, кадр сервер не получает.
- Обработчик `close` у Bun вызывается и при закрытии со стороны сервера: девятое соединение, отказанное хостом, тоже проходит через `PageSockets.close`.
- В приёмочном тесте сборка `PageHost` берёт уже существующую переменную `places`.

#### Расхождения брифа с кодом

- «Новый тип `onMessage` совместим со старыми обработчиками» верно для заглушек `StubEnd`, но `end.onMessage((m) => arr.push(m))` (выражение возвращает число) по типу `Promise<void> | void` даёт TS2322. Два таких вызова в `page-wire.test.ts` переписаны в блоки; в других файлах их нет.
- Тесты `page-host.test.ts:142` и `:160` («контекст по умолчанию», «place канала») заменены, а не дополнены.

#### Кандидат в чистку тестов

- `W/server/page-host.test.ts` — помощник `expectJsonOnly` (2 вызова): `Pushed` теперь сам разбирает JSON из строки, проверка круга JSON всегда истинна. Решение orchestrator: оценит ревью фазы; подтвердит — снимается правкой в этой же фазе.

### Реализация, часть 1 — автор (`general-purpose`, Opus, 2026-11-18)

Порт соединения, пределы, освобождение при обрыве. Коммита нет; тесты не правились. Проверено orchestrator: `bun test` — 2858 pass, 46 fail, 2 незагружаемых файла (все — по причинам части 2); `biome` чистый; `tsc` — 11 ошибок, все части 2; дифф ядра, мессенджеров, примеров и сканеров пуст.

#### Сделано

`W = packages/web-ui/src`.

- **Провод:**
  - `W/wire/page-wire.const.ts` — снят `QUIET_TURNS`; добавлены `MAX_SERVER_TEXT`, `PAGE_CLOSE`;
  - `W/wire/page-frames.ts` — `PageFrames.server(text)`: длина, `JSON.parse`, схема;
  - `W/wire/page-wire.types.ts`, `page-wire.ts` — пуш строкой, промис обработчика, `settled()` без счёта ходов.
- **Сервер:**
  - `W/server/page-outbox.ts` — `PageOutbox`, тексты `warn` — `OUTBOX_WARNINGS`;
  - `W/server/page-sockets.ts` — `PageSockets`, тексты лога — `SOCKET_LOGS`;
  - `W/server/page-host.ts` — `hello` и соединение идут через `PageOutbox`;
  - `W/server/page-server.types.ts` — типы моста и отправки.
- **Клиент:**
  - `W/client/page-socket.types.ts`, `page-socket-end.ts`, `page-browser-socket.ts`;
  - `W/client/page-client.ts` — `receive` возвращает промис через `idle()`.
- **Вход и документы:**
  - `W/index.ts` — экспорт моста, конца сокета, адаптера и их типов;
  - `docs/decisions.md` — `D-UI-71`, хвосты `D-UI-69` и `D-UI-33`;
  - `docs/guides/channel-package.md` §6 и §11;
  - `debt.md` — удалены DEBT-UI-7 и DEBT-UI-8.
- **Зелёные:** `page-wire` (28), `page-outbox` (8), `page-sockets` (12), `page-socket-end` (18), весь `client/` (112), стражи `checks`.

#### Решения по месту

- `PageFrames` — класс с частным конструктором: biome ругается на класс из одних статических методов (`noStaticOnlyClass`). Прецедент ядра (`json-record.ts`) — функция; оценит ревью.
- На двоичный кадр мост пишет один `warn` на сокет — как `PageConnection` на мусор.
- Сбой `connect` хоста закрывает сокет тем же кодом `4403`, что и отказ.
- После закрытия кодом `4400` (кадр до `hello`) мост закрывает связь, как только `connect` завершится.
- Конец сокета доставляет кадр только обработчикам, подписанным к моменту прихода; `PageClient` подписывается в конструкторе. Пометка для Ф4.

### Реализация, часть 2 — автор (`general-purpose`, Opus, 2026-11-18)

Личность по токену, место личности, проверка источника. Коммита нет; тесты не правились.

Гейт orchestrator: `bun run check` — biome 553 файла, `tsc` чистый, **2933** теста, 0 fail, **20** снимков, 166 файлов. Дифф ядра, мессенджеров, примеров и сканеров пуст; в `acceptance` — 3 строки сборки `PageHost`; `grep` на `QUIET_TURNS`, `PagePlace`, `DEFAULT_PLACE`, `Asia/Oral` и таймеры в новых тестах — пусто. Тест настоящего сокета и провода — 20 прогонов подряд (итог — в «Решении orchestrator по гейту»).

#### Сделано

`W = packages/web-ui/src`.

- `W/server/page-server.types.ts` — новая `PageHostSpec` (`tokens` асинхронный, `callers`, `places`); сняты `identities`, `place?`, `PagePlace`; добавлены `PageHeaders`, `PageGateSpec`, `PageGateRefusal`.
- `W/server/page-server.const.ts` — `HOST_LOGS` (`tokens`, `context`): фиксированные тексты `error`.
- `W/server/page-host.ts`:
  - `RenderContexts(spec.callers, spec.places)` создаётся в конструкторе;
  - частные `identify(token)` и `context(uuid)` — порт в `try`, бросок → `error` и `refused`;
  - сняты `DEFAULT_PLACE` и реэкспорт `PagePlace`;
  - проверка `CONNECTION_LIMIT` — после последнего `await`.
- `W/server/page-gate.ts` — `PageGate.admit(headers)`: источник первым, затем cookie (одно вхождение имени, значение по `PageId`); синхронный, без лога.
- `W/index.ts` — + `PageGate` и три типа; − `PagePlace`.
- Документы: `D-UI-72`, `D-UI-73`; хвосты `D-UI-33` и `D-UI-41`; гайд §6 «Личность», §7 «Пропуск страничного канала», §11; `README.md:53`.

#### Решения по месту

- `PageGate` отвергает `Origin: 'null'`, даже если строку `'null'` положат в `origins`: её шлют песочница и `file:`.
- Бросок `callers.resolve` внутри `RenderContexts.of` ловится тем же `try`, что и бросок `places`; текст — «сбой порта места или вызывающего».
- `identify` и `context` при неудаче возвращают `undefined`, без `Result`: «не узнал» и «сбой, записанный в лог» для вызывающего одинаково `refused`.

#### Вопросы аудитору

- Несколько заголовков `Cookie` (HTTP/2): `Headers.get('cookie')` склеивает их через `, ` — выйдет отказ `token`, а не подмена. Нужен ли разбор такого случая?
- Значение cookie в кавычках (`"t1"`) берётся как есть. Нужно ли снимать кавычки?

### Решение orchestrator по гейту (2026-11-18)

- Гейт зелёный с первого прогона после части 2; отчёты авторов сверены с фактом (числа тестов, `tsc`, пустой дифф ядра и мессенджеров).
- Устойчивость теста настоящего сокета: 20 прогонов `page-socket.test.ts` и `page-wire.test.ts` подряд — красных нет.
- Решения авторов по месту приняты до ревью; `PageFrames` (класс с частным конструктором) и `expectJsonOnly` — на оценку `dmg-reviewer`; два вопроса о разборе `Cookie` — `dmg-security-auditor`.
- Аудит и ревью запущены параллельно: оба только читают один и тот же diff, правки по обоим отчётам — одним вызовом автора.

### Аудит безопасности — `dmg-security-auditor` (Opus, 2026-11-18)

`error` нет: пути, которым клиент, чужая страница или другой человек получили бы чужую личность, данные или пропуск, не найдено. Три `warn`, четыре `info`. Пробники — вне репо (сырые запросы к настоящему `Bun.serve`, поток кадров).

| № | severity | Место | Суть | Что сделать |
|---|---|---|---|---|
| 1 | warn | `server/page-sockets.ts:95-97`; гайд `:171` | `push` не смотрит, что вернул `socket.send`. У Bun после предела очереди отправки (по умолчанию 16 МиБ) сообщение тихо выбрасывается, а закрытие по этому пределу выключено. Человек открывает 8 соединений и не читает сокет: сервер держит до 128 МиБ на личность, выброшенные `result` и `signal` пропадают без следа | настройки привязки в гайд и `D-UI-71` либо закрытие сокета в коде |
| 2 | warn, вне diff | `server/page-connection.ts:100-106, 129-131`; ядро `server-calls.ts:49-54` | отказ подписки (повтор id, сверх предела, бросок адреса) пишет `warn` на каждый кадр, а не раз на соединение; так же на каждый вызов — `command UC по событию`. Пробник: 1000 повторов `watch` — 1000 записей | `warnOnce` для отказов подписки и тест; для ядра — пункт в `D-UI-73` |
| 3 | warn | гайд `:171, :195`; `D-UI-72` | гайда не хватает, чтобы подключить мост безопасно: (а) `maxPayloadLength` — верхний предел около `3 × MAX_CLIENT_TEXT`, а не «не меньше»; (б) обработчик `close` обязателен; (в) `data` при `upgrade` — только из `gate.admit`; (г) формат `origins`: нижний регистр, без слеша, порт только нестандартный; (д) префикс `__Host-` под HTTPS — иначе соседний поддомен подсовывает свою cookie; (е) энтропия токена; (ж) предел частоты рукопожатий — у прокси | дописать (а)–(ж) в гайд |
| 4 | info | `server/page-sockets.ts:54-58` | поток рукопожатий без личности при медленном `tokens` даёт `warn` на каждое | предел частоты — у прокси (№ 3ж) |
| 5 | info | `server/page-gate.ts:20-24` | конструктор проверяет только непустой список: при `origins: ['']` пустой `Origin` проходит | проверять каждый элемент, тест |
| 6 | info, вне diff | `dmg-core` `app/replay/command-replay.ts:58-70` | `requestId` клиента (до 256 символов любого набора) вставлен в текст `info` на каждый повтор: при текстовом логгере строки подделываются | `dmg-core`: `requestId` — в поле записи; `D-UI-73`: ограничить набор символов идентификаторов |
| 7 | info | `server/page-host.ts:67-68` против `page-sockets.ts:116` | `hello` уходит раньше, чем мост запоминает связь; честный клиент не попадает под «кадр до `hello`» только потому, что ввод-вывод идёт после микрозадач | JSDoc порта: после `push(hello)` — без `await`; либо мост запоминает связь до первого `push` |

**Ответы на вопросы автора.**
- Склеенные заголовки `Cookie` разбирать не нужно: Bun склеивает повторные через `; `; при склейке через `, ` выходит отказ `token` или токен с хвостом, которого хранилище не узнает. Подмены нет.
- Кавычки у значения не снимать: токен выдаёт приложение без кавычек; снятие дало бы два написания одного пропуска.

**Лог ядра.** `module` и `uc` попадают в лог только после того, как пара найдена в объявленных — это имена сервера, не строки клиента. `correlationId` — только в `error` при дефекте сервера, объём ограничен; изъян — набор символов (№ 6). Находки `error` вне diff нет.

**Проверено, замечаний нет:** личность, место и след — только из пропуска; гонка «закрытие во время `connect`», повторное открытие, пуш после закрытия; `Origin` (регистр, слеш, порт, `null`, два заголовка, пустой); `Cookie` (повтор имени, имя-часть, пустое, длинное; заголовок больше 16 КиБ Bun отвергает сам); пределы и единицы (множитель 3 байта на единицу верен); разграничение людей; лог без данных клиента; поведение клиента на плохой сервер; документы не обещают лишнего.

**Передано дальше:** настройки привязки, флаги cookie и токен — пометка Ф10; после `4403` не переподключаться в цикле, срок ожидания `hello`, повторная подписка в пределах лимита — пометка Ф4.

### Ревью — `dmg-reviewer` (Opus, 2026-11-18)

`error` нет; 6 `warn`, 8 `info`. Находки подтверждены мутациями на копии репо и пробниками вне репо.

| № | ID | Место | Суть | severity |
|---|---|---|---|---|
| 1 | D-UI-71 | `client/page-client.ts:444-450` | ожидание в `idle()` не закреплено тестом: с телом `return;` все тесты `web-ui` и приёмочный зелёные — проходят везением в счёте ходов | warn |
| 2 | CODE-04 | `wire/page-wire.ts:76-80, 146-151` | `@see` у `settled()` ведёт на тест, который не доказывает отсутствие тупика: при `later()`, ждущем работу до конца, `page-wire.test.ts` зелёный | warn |
| 3 | TST-09 | `server/page-host.test.ts:131-135, :502, :628` | `expectJsonOnly` — тавтология: `Pushed` кладёт результат `JSON.parse` | warn |
| 4 | CODE-04 | `page-client.ts:420-424`; `page-host.ts:17-21, :38-42`; `page-wire.types.ts:17`; `page-server.types.ts:27, :83` | `D-UI-NN` посреди фразы, а не в первом предложении JSDoc | warn |
| 5 | CODE-03 | `wire/page-frames.ts:15-17` | частный конструктор только обходит biome `noStaticOnlyClass`; прецедент репо — функция с обоснованием (`core/src/server/json-record.ts`) | warn |
| 6 | D-UI-71 | `wire/page-wire.types.ts:14-23`, `server/page-sockets.ts:54-58` | «до связи» равно «до `hello`» только у порта, который после пуша `hello` разрешает `connect` без дальнейших `await`; условие нигде не записано | warn |
| 7 | — | `wire/page-wire.test.ts:601-602` | `expect(wire.settled()).rejects` без `await`, `settled()` зовётся дважды | info |
| 8 | D-UI-71 | `server/page-sockets.test.ts:182-195` | «после `4400` связь закрывается по завершении `connect`» не проверено | info |
| 9 | D-UI-72 | `page-gate.test.ts:64-79`, `page-host.test.ts` | не проверены `'null'` в списке `origins` и бросок `callers.resolve` | info |
| 10 | D-UI-71 | `client/page-socket-end.ts:28-33` | кадр до подписки `onMessage` теряется молча | info |
| 11 | — | `server/page-outbox.ts:41-47` | длинный `hello` отбрасывается: на сокете клиент ждёт вечно, в `PageWire` — `refused` | info |
| 12 | D-UI-71 | `docs/decisions.md`, гайд §6 | не упомянут `warn` раз на сокет при двоичном кадре | info |
| 13 | CODE-01 | `client/page-client.const.ts:21-22` | `SOCKET_NORMAL_CLOSE` нужен только адаптеру сокета | info |
| 14 | TST-09 | `wire/page-wire.test.ts:220-237` | тест держится на счёте микрозадач (50 против около 10 у `settled`) | info |

**Решения авторов по месту:** `PageFrames` с частным конструктором — переделать (№ 5); остальные принять: `warn` на двоичный кадр (дописать в `D-UI-71`), код `4403` на сбой `connect`, закрытие связи после `4400` (добавить проверку), доставка только подписанным (пометка в JSDoc), отказ `Origin: 'null'` и общий перехват броска `callers.resolve` (добавить тесты), `undefined` вместо `Result` в частных методах.

**Проверено, замечаний нет:** `settled()` при броске обработчика и обрыве во время обработки; гонки и состояние `PageSockets`; `onBreak` один раз; `PageOutbox`; порядок `await` и предел соединений в `PageHost`; `PageGate` без лога; зоны и глобалы; таймеров нет; граница «ответ на свой вызов» доказывает «чужой экран не перечитан»; состав входа (17 имён и типы); документы сходятся с кодом (кроме № 12); ядро, мессенджеры, примеры, сканеры без правок, прежние сценарии не ослаблены.

**Кандидат в чистку тестов:** `wire/page-wire.test.ts:150` — `JSON.parse(JSON.stringify(parsed))` от результата `JSON.parse`; та же тавтология, была и до среза.

### Решение orchestrator по аудиту и ревью (2026-11-18)

`error` нет ни в одном отчёте. Все `warn` закрываются правкой в этой фазе, одним вызовом автора. Обозначения: А — аудит, Р — ревью.

**Правки кода и тестов.**

1. **Р1.** Тест в `client/page-client.test.ts` на `StubEnd`: промис обработчика сигнала разрешается, когда область `ready`, ревизия 2, `refreshing: false`. Проверить мутацией (`idle()` с телом `return;` — тест красный), мутацию вернуть.
2. **Р2.** Тест в `wire/page-wire.test.ts`: обработчик сигнала шлёт `call` и ждёт `result` по тому же проводу, `settled()` разрешается. Проверить мутацией (`later()` ждёт работу до конца — тест красный), вернуть. `@see` у `settled()` — на этот тест.
3. **Р3 и кандидат в чистку.** Удалить `expectJsonOnly` и два вызова в `page-host.test.ts`; удалить тавтологию `page-wire.test.ts:150`. Остальные проверки этих тестов остаются.
4. **Р4.** Ссылки `D-UI-NN` — в первое предложение JSDoc в названных местах.
5. **Р5.** `PageFrames` → функция `serverFrame(text)` в `wire/page-frames.ts` с фразой-обоснованием по прецеденту `json-record.ts`; проверка «не экспортируются» в `package-manifest.web-ui.test.ts` — на новое имя. Отклонение от общего предпочтения классов: класс без состояния здесь — обход линтера, прецедент функции в ядре уже принят.
6. **Р6, А7.** JSDoc `PageServerPort` и `D-UI-71`: после пуша `hello` `connect` разрешается без дальнейших `await`; иначе мост примет кадр честного клиента за кадр до связи.
7. **Р7.** `await expect(...).rejects`, один вызов `settled()`.
8. **Р8.** В тест кадра до `hello` — проверка, что связь закрыта по завершении `connect`.
9. **Р9.** Тесты: `'null'` в списке `origins` не открывает проход; бросок `callers.resolve` — `refused` и один `error`.
10. **Р10.** JSDoc `PageSocketEnd.connect`: подписка `onMessage` — сразу после `await connect`, без других `await` между ними.
11. **Р13.** `SOCKET_NORMAL_CLOSE` — в `client/page-socket.const.ts`.
12. **А2.** `PageConnection`: отказы подписки (повтор id, сверх предела, бросок адреса) пишут `warn` раз на соединение на каждый вид; тест «N повторов — один `warn`». Сообщение `watch-refused` клиенту уходит на каждый кадр, как раньше.
13. **А5.** `PageGate`: конструктор проверяет каждый элемент `origins` — непустой, не `'null'`, совпадает со своей канонической формой (схема и хост в нижнем регистре, без пути и слеша); иначе бросок сборки. Тест.
14. **А1.** Код моста не меняется: пакет не знает, что возвращает `send` у среды. Привязка обязана включить закрытие по пределу очереди отправки — в гайд и `D-UI-71`; тестовая привязка в `page-socket.test.ts` ставит эти настройки как образец.

**Документы.**

15. **А3.** Гайд, «Привязка к серверу сокетов» и «Пропуск страничного канала», пункты (а)–(ж): верхний предел кадра (`maxPayloadLength` около `3 × MAX_CLIENT_TEXT` байт), `closeOnBackpressureLimit: true` и `backpressureLimit` не меньше `3 × MAX_SERVER_TEXT` байт, обязательный обработчик `close`, `data` при `upgrade` только из `gate.admit`, формат `origins`, префикс `__Host-` и `Secure` под HTTPS, токен — не меньше 128 случайных бит в base64url, предел частоты рукопожатий — у прокси, заголовки запроса на `upgrade` в лог не писать.
16. **Р12.** `D-UI-71` и гайд §6: `warn` раз на сокет при двоичном кадре.
17. **А2 (ядро), А6.** Ядро и `dmg-core` в фазе не правятся. В `D-UI-73` — два пункта к переносу приёма в платформу: `warn` приёма — раз на сессию; набор символов идентификаторов клиента ограничен. В `debt.md` — две новые записи (следующие номера после `DEBT-UI-29`): `warn` приёма вызова в ядре без предела на соединение; набор символов идентификаторов клиента не ограничен.

**Без правки.**

- **Р11** (длинный `hello`) и срок ожидания `hello` у клиента — пометка Ф4.
- **Р14** — тест остаётся: с тестом из п. 2 счёт ходов больше не единственное доказательство.
- **А4** — закрыто пунктом гайда о пределе частоты.
- **А6, `dmg-core`:** `requestId` клиента в тексте лога повторов — находка вне пакета, Нурболату в итог фазы.

### Доработка по аудиту и ревью — автор (`general-purpose`, Opus, 2026-11-18)

Все 17 пунктов решения сделаны. Гейт orchestrator: `bun run check` — biome 554 файла, `tsc` чистый, **2944** теста, 0 fail, **20** снимков; 20 прогонов подряд `page-socket`, `page-wire`, `page-client` — красных нет; мутации возвращены (сверено по коду); дифф ядра, мессенджеров, примеров и сканеров пуст. Коммит пакета — `11adda2`.

#### Сделано

`W = packages/web-ui/src`.

- **Новые тесты с мутацией:**
  - `W/client/page-client.test.ts` — промис обработчика сигнала разрешается после перечитывания; на `idle()` с телом `return;` красный (`refreshing: true`, ревизия 1);
  - `W/wire/page-wire.test.ts` — обработчик сигнала шлёт `call` и ждёт `result` по тому же проводу; на `later()`, ждущем работу до конца, красный по сроку. `@see` у `settled()` — на него.
- **Чистка тестов:** снят `expectJsonOnly` (2 вызова) и тавтология `page-wire.test.ts:150`; `rejects` — с `await`, один вызов `settled()`.
- **Код:**
  - `W/wire/page-frames.ts` — функция `serverFrame` вместо класса `PageFrames`;
  - `W/server/page-connection.ts` — отказы подписки пишут `warn` раз на соединение на вид; `watch-refused` — на каждый кадр; тест: 7 отказов — 2 `warn`;
  - `W/server/page-gate.ts` — проверка каждого элемента `origins` (`new URL(o).origin === o`, не `'null'`), иначе бросок сборки; тесты;
  - `W/client/page-socket.const.ts` — `SOCKET_NORMAL_CLOSE`;
  - JSDoc: ссылки `D-UI-NN` в первом предложении; условие порта «после `hello` — без `await`»; подписка `onMessage` сразу после `connect`.
- **Тесты:** связь закрыта после `4400` по завершении `connect`; бросок `callers.resolve` — `refused` и один `error`; тестовая привязка ставит `maxPayloadLength`, `backpressureLimit`, `closeOnBackpressureLimit`.
- **Документы:** гайд — шесть обязательных условий привязки и требования к пропуску (`__Host-`, `Secure`, токен от 128 бит, формат `origins`); `D-UI-71` (очередь отправки, `warn` на двоичный кадр, условие порта), `D-UI-72` (формат `origins`), `D-UI-73` (два пункта к переносу приёма); `debt.md` — `DEBT-UI-30` (`warn` приёма вызова в ядре без предела на соединение) и `DEBT-UI-31` (набор символов идентификаторов клиента не ограничен).

#### Отклонения

- Отдельного теста «`'null'` в списке `origins` не открывает проход» нет: после проверки элементов такие ворота не собираются — его заменяет тест броска конструктора.
- В гайде §6 «Пределы» дописан `warn` раз на соединение при отказе подписки — следствие правки `PageConnection`.

### Решение orchestrator по доработке (2026-11-18)

- Повторное ревью не запускалось: `error` в отчётах не было (agents.md §10), доработка сверена гейтом, прогонами и проверкой возврата мутаций.
- **Критерии фазы выполнены:** тест на каждый предел и на обрыв; клиент личность не шлёт; чужой токен и чужой источник отклонены; счёта ходов в проводе нет; в серверной половине нет глобалов среды и браузера; аудит без `error`; `check` зелёный.
- **Нурболату в итог фазы:** находка вне пакета — `dmg-core` вставляет `requestId` клиента в текст лога повторов команд (`app/replay/command-replay.ts`); правка — отдельным релизом `dmg-core`, в треке не делается.
