# Фаза 7: приёмка документации

Ход фазы: сверка документов проекта с кодом (`documentarian`, Fable) и свежий читатель (Fable, `general-purpose`, без заготовки, треков, `conductor/roadmap/` и истории git) шли параллельно, 2026-11-25. Правки по расхождениям — оркестратор (Opus); дефекты пакетов — в их репо.

## Сверка ответов с §3 заготовки

| № | Вопрос | §3 заготовки | Сходится | Документ → решение | Пробел (правка — «Правки» ниже) |
|---|---|---|---|---|---|
| 1 | Сборка бэка в раннерах | §3.1 «Раннеры» | да | `dmg-core` `concepts/layers.md` «Почему так» → D-106; D-OS-4 | — |
| 2 | Общий экран двух сторис; нужный другому разделу | §3.5 (`shared/`, `leads`, вспомогательный) | да | `dmg-ui` `concepts/frontend-layers.md` п. 7, `guides/story-screen-notification.md` §10 → D-UI-119, D-UI-120 | — |
| 3 | Экран / сторис / чужая сторис / модуль | §3.5 (Р-8, владелец цели) | да | `frontend-layers.md` п. 6–7; `ui/controller-to-dmg-ui.md` §2 → D-UI-119 | — |
| 4 | `scode` отдельно; цена | §3.5 «`scode` — в реализации», цена — два пакета | да | `dmg-ui` D-UI-117 «Цена», D-UI-118; D-OS-7 «Цена» | — |
| 5 | Представление чужого экрана | §3.6 «Запрещено», переход / карточка / свой экран | да | `guides/shared-brick.md` §1, §3–4 → D-UI-120 | триггер карточки в `ui-manifests.md` расходится с `shared-brick.md` (П-14) |
| 6 | Кирпич React + Svelte | §3.6 веб-компонент, `lit`, подводные камни | да | `shared-brick.md` §5 → D-UI-120 | первый `<канал>-kit` не под `workspaces` `frontend/*/*` — П-3 |
| 7 | Вынос «школы для бота» | §3.4, СР-3 | да (частично) | `dmg-ui` `guides/extract-frontend-module.md` → D-UI-116…118; D-OS-2, D-OS-7 | нет привязки к проекту: корневые проверки, факты школы — П-10 |
| 8 | Вынос модуля бэка, Go | §3.4, СР-1, СР-2 | да (частично) | `dmg-core` `guides/extract-module.md` → D-106, D-108, D-109; D-OS-2, D-OS-4 | домен — один пакет, публикуется целиком (цена D-OS-2) — П-10 |
| 9 | Вспомогательный модуль, не `shared` | §3.5 «Вспомогательный модуль» | да | `frontend-layers.md` п. 6 → D-UI-119, UI-37 | — |
| 10 | `.ncode`, уведомление и `refresh` | §3.7 | да | `story-screen-notification.md` §3–5 → D-UI-22, D-UI-23 | — |
| 11 | MCP и документация по графу | §3.7 (`dmg-cli`, этап 4; MCP-транспорт — раннер, D-18) | да (уверенность низкая) | `story-screen-notification.md` §7; `dmg-core` `reference/transport.md` §3 → D-18 | исполнитель не назван, `docs-strategy.md` описывает несуществующие команды как есть — П-11 |
| 12 | Обход запрета импорта между фронт-модулями | §3.6 «Отступление» — запись долга | да | `shared-brick.md` §6 → D-UI-120, ARC-12 (D-111) | `debt/README.md` не называет поле «Правило» — П-12 |

Итог: 12 из 12 сходятся с §3 и ведут к документу и решению. Три ответа неполны из-за пробелов документов проекта, а не из-за расхождения с §3 (7, 8, 11) — закрыты правками ниже.

## Правки (оркестратор, `8a2f260`)

- **Отчёт `documentarian`:** строки 1–25, 27–31, 33, 34 — исправлены; 32 (`exports` `be-wish`, `be-questionnaire`) — лишние входы сняты в коде (подпути никто не импортирует). 30 — Д-2: `dmg-ui` `a367033` (`naming.md`, «Линтер»); 31 — `dmg-core` `038fe42` (`rules.md`, «Карта линтера»); оба без тега (`q_t3wgwcc19g` = A, Нурболат: со следующим релизом пакетов).
- **Не правлено:** строка 26, часть «гейт»: `packageRepo` в `scripts/agent-gate.ts` ищет `file:` у `dmg-core` и с D-61 всегда даёт `undefined`, поэтому предупреждение о незакоммиченных правках репо пакета не срабатывает. Это код проекта вне трека, он был до Ф7 — передано Нурболату (итог Ф7).
- **Свежий читатель («Что мешало»):** 1, 2 — статус `vision.md`, `docs-strategy.md` (П-11: там же назван исполнитель — `dmg-cli`, этап 4); 3 — вход графа в `index.md`; 4 — триггер карточки в `ui-manifests.md` (П-14); 6 — шапка `rules.md`; 8 — D-OS-7; пробелы 7, 8 — раздел «Вынос единицы в проекте» в `index.md` (П-10); поле «Правило» — `debt/README.md` §2 (П-12); `workspaces` для первого `kit` — `naming.md` «Фронт», пять мест (П-3). Не правлено: 5 — пример `frontend/school/telegram` в гайде `dmg-ui` (пример пакета, имя канала проекта — в «Вынос единицы в проекте»); 7 — D-53 в «Почему так» `dmg-core` (связь есть: тип субъекта в `kernel`, а не в сборке).

## Отчёт свежего читателя


Все пути — от корня `/home/nur/dev/kalki/u7-school/`. Читал только разрешённые документы; код открывал лишь для сверки путей и конфигов. Битых markdown-ссылок в разрешённых документах нет (прогнал скриптом), ссылки в запрещённое перечислены в конце.

Итог: на 9 вопросов документы отвечают уверенно, на 2 — частично (7, 8: проектной привязки шагов нет), на 1 — слабо (11: исполнитель не назван).

---

### 1. Почему сборка бэка — в раннерах, а не в платформе?

Сборка выбирает технологии (хранилища, шину, транспорт) и состав процесса — это знание о запуске, а не о домене. Платформа приложения (`kernel` + домен) должна быть едина при любом запуске, и из неё строится граф. На оси реализаций сборке тоже не место: получился бы цикл «модуль → сборка → модуль», и вынесенный модуль унёс бы чужой состав. В проекте к этому добавлено: сведения школы — данные запуска; в домене они попали бы в граф и ушли бы с вынесенным модулем.

- **Документ:** `node_modules/dmg-core/docs/concepts/layers.md` § «Почему так» (первый пункт) и § «Как это работает» п. 4; `conductor/architecture/decisions.md` D-OS-4 («Почему», «Отвергнуто: сборка в `platform/app`»).
- **Решение:** D-106, D-53, D-50, D-52 (dmg-core); D-OS-4 (проект). Сценарии GR-01, GR-02.
- **Проверка:** `arch:check` — ARC-06 (реализации не видят сборку), ARC-07 (что видит сборка), ARC-08 (раннер-процесс не видит реализации), ARC-16 (вход графа не доходит до реализаций и сборки).
- **Уверенность:** высокая.

### 2. Куда положить экран, общий для двух сторис раздела? А нужный другому разделу?

Общий для ≥2 сторис одного модуля — в `shared/` во всех трёх деревьях по одному пути: `platform/ui/src/<m>/shared/<экран>.screen.ts`, `frontend/<m>/logic/src/shared/<экран>.scode.ts`, `frontend/<m>/<канал>/src/shared/<экран>.view.ts`. Экран другому разделу не отдаётся: сторис включает только экраны своего модуля. Другой раздел ведёт `leads` на `start` сторис владельца. Если у цели нет раздела-хозяина и ведут ≥2 модулей — вспомогательный модуль. Нужна только часть данных — карточка; та же логика — свой экран на тех же UC. В проекте `shared/` пока нет: модуль `school` из одной сторис.

- **Документ:** `node_modules/dmg-ui/docs/concepts/frontend-layers.md` § «Как это работает» п. 7 (таблица); `node_modules/dmg-ui/docs/guides/story-screen-notification.md` § 10 п. 1, 3; `node_modules/dmg-ui/docs/guides/shared-brick.md` § 1.
- **Решение:** D-UI-119, D-UI-120; сценарии GR-UI-06, GR-UI-03, GR-UI-07.
- **Проверка:** `NM-01` (тест `scripts/ui-file-names.test.ts`: экран одной сторис в `shared/` или двух — вне `shared/` — нарушение); `arch:check` — UI-35, UI-03, UI-36, UI-25.
- **Уверенность:** высокая.

### 3. Когда путь — экран, когда сторис, когда сторис другого модуля, когда отдельный модуль?

- **Экран своей сторис** — ни одного признака сторис: шаг общей цели, без своего исхода и доступа, один вход.
- **Отдельная сторис модуля** — хотя бы один признак: своя цель, свой исход или доступ, больше одного входа, свой путь из нескольких экранов.
- **Сторис другого модуля** — цель принадлежит другому разделу: лежит у владельца цели, второй ведёт `leads`.
- **Вспомогательный модуль** — у цели нет раздела-хозяина и в неё ведут ≥2 модулей; пока ведёт один — сторис лежит у него.

Вложенных сторис нет (`leads` — граф, а не дерево). Папка на 8–10 экранов — повод проверить группы по признакам. Проект добавляет: «сомнение — экран», разделить позже дешевле, чем слить.

- **Документ:** `node_modules/dmg-ui/docs/concepts/frontend-layers.md` § «Как это работает» п. 6–7; `conductor/architecture/ui/controller-to-dmg-ui.md` § 2.
- **Решение:** D-UI-119, D-UI-96; сценарии GR-UI-06, GR-UI-01, GR-UI-03, GR-UI-07.
- **Проверка:** сам выбор — руками (ревью); последствия держит `arch:check` (UI-35, UI-36, UI-37, UI-03, UI-24) и `NM-01`.
- **Уверенность:** высокая. Критерии записаны дважды — в пакете и в проекте, формулировки чуть разные, но не противоречат.

### 4. Зачем `.scode` отдельно от манифеста экрана? Чем платим?

Манифест (`ScreenDef`) статичен и описывает, что есть; код (`ScreenCode`) исполняет — вызывает UC, ведёт действия. Раздельно, потому что:
- граф и документация строятся из описания без загрузки реализаций;
- у браузера и сервера могут быть разные реестры кода;
- описание и код нейтральны к каналу, новый канал встаёт без их правки.

Поле `code: () => import()` в манифесте отвергнуто: манифест ссылался бы на путь кода.

Чем платим: правка экрана трогает до трёх мест (в проекте — 2–3 пакета); папка сторис и переименование — в трёх деревьях; реестр кода на каждый модуль и сборка в каждой оболочке; при выносе пакеты описания и кода публикуются в приватный реестр; код без `done` обнаружится только при первом `open` экрана.

- **Документ:** `node_modules/dmg-ui/docs/decisions.md` D-UI-7, D-UI-117 («Цена», «Отвергнуто»), D-UI-118 («Цена»), D-UI-119 («Цена»); `frontend-layers.md` § «Почему так»; `story-screen-notification.md` § 4, § 8; `conductor/architecture/decisions.md` D-OS-2, D-OS-7 («Цена»).
- **Решение:** D-UI-7, D-UI-117, D-UI-118; D-OS-7. Сценарии GR-UI-05, GR-02 (dmg-core), GR-UI-01.
- **Проверка:** `arch:check` — UI-28, UI-30, ARC-16; UI-06 (отказ конструктора реестра, если экрану нет загрузчика); `NM-01` (пара `.screen` ↔ `.scode` по пути).
- **Уверенность:** высокая.

### 5. Можно ли взять представление экрана другого модуля? Что вместо?

Нельзя: внутренности чужого модуля (код, представления, реестры) и представления чужих экранов закрыты. Экран — граница модуля, к нему ведёт переход. Вместо:
- весь экран — переход на `start` его сторис (`leads`);
- часть данных — карточка (описание кирпича у хозяина, наружу через `public.ts`);
- та же логика — свой экран на тех же UC;
- кирпич с хозяином — `frontend/<m>/<канал>/public.ts`;
- кирпич без хозяина — `frontend/<канал>-kit`;
- общее кода — `frontend/app`.

- **Документ:** `node_modules/dmg-ui/docs/guides/shared-brick.md` § 1, § 3, § 4; `node_modules/dmg-ui/docs/decisions.md` D-UI-120.
- **Решение:** D-UI-120; сценарии GR-UI-04, GR-UI-01.
- **Проверка:** `arch:check` — UI-32, UI-31, UI-35, UI-03. Не держит машина: `public.ts` может реэкспортировать представление экрана, проверка промолчит — только ревью.
- **Уверенность:** высокая. Про карточку — средняя: манифеста карточки нет, а триггер его появления назван по-разному (см. «Что мешало», п. 4).

### 6. Как сделать компонент, общий для раздела на React и раздела на Svelte? Что может сломаться?

Веб-компонент (Custom Element, например на `lit`): работает в любом фреймворке. Место то же: без хозяина — `frontend/web-kit`, с хозяином — `public.ts` канала `web` модуля-хозяина. Что может сломаться:
- реестр тегов глобальный — одна версия тега на страницу, два раздела с разными версиями рядом не встанут;
- React до 19 не передаёт свойства-объекты и не слушает события Custom Element — нужны обёртки;
- стили раздела в Shadow DOM не проникают — тема только через CSS-переменные оболочки;
- SSR ограничен;
- `lit` — зависимость проекта, пакет веб-компоненты не исполняет и не проверяет.

Смену фреймворка в области при переходе между разделами делает представление области — образца нет.

- **Документ:** `node_modules/dmg-ui/docs/guides/shared-brick.md` § 5; `frontend-layers.md` § «Сценарии роста» (GR-UI-03, GR-UI-04); `conductor/architecture/naming.md` § «Фронт».
- **Решение:** D-UI-120, D-UI-116, D-UI-89; сценарии GR-UI-04, GR-UI-03.
- **Проверка:** место кирпича — `arch:check` (UI-33, UI-32, UI-31), `NM-01`; всё про веб-компонент — руками.
- **Уверенность:** средняя. Документ сам помечен «вживую не проверено», это план. В проекте web-канала и `kit` нет вовсе: первый `frontend/<канал>-kit` придётся добавить в `workspaces`, карту линтера, `UiCodeScanner` и `NM-01` (сейчас `workspaces` — `frontend/*/*`, каталог `frontend/web-kit` под шаблон не попадает).

### 7. Как вынести «школу для бота» в свой репозиторий — по шагам?

Единица — пара «модуль × канал». В проекте это `frontend/school/chat` (`@u7-scl/fe-school-chat`), а не `frontend/school/telegram`, как в примере гайда: канала `telegram` у проекта нет. Шаги:
1. `bun run check` зелёный (UI-28…UI-34, ARC-14…16, UI-06, UI-35…37, `NM-01`).
2. Состав: уходит пакет пары; код `@u7-scl/fe-school` обычно остаётся у владельца описания и ставится пакетом.
3. Публикация `@u7-scl/ui`, `fe-school`, `kernel`, `domain` в приватный реестр (git-зависимость Bun берёт репозиторий целиком).
4. Согласованный выпуск: новый экран в описании без представления — отказ UI-06 при старте оболочки монолита.
5. Свой `tsconfig.json` (сейчас `extends: ../../../tsconfig.json`).
6. Своя оболочка для разработки: приложение UI только со сторис модуля, сборки `AppCodeLoaders`/`AppChatViews`, вызов UC через `ModuleApiDispatch` или подставное приложение.
7. Тесты единицы: UI-06, CH-01 на оболочке разработки, `NM-01` с зоной `channels`.
8. Монолит ставит пакет и берёт его вход `.`; граф не меняется.

- **Документ:** `node_modules/dmg-ui/docs/guides/extract-frontend-module.md` § 2–3, § 6; привязка — `conductor/architecture/decisions.md` D-OS-2, D-OS-7; `conductor/architecture/naming.md` § «Фронт».
- **Решение:** D-UI-116…D-UI-118, D-UI-120; D-108 (dmg-core); D-OS-2, D-OS-7. Сценарий GR-UI-01 (канал целиком — GR-UI-02).
- **Проверка:** шаги 1 и 8 — машина (`arch:check`, конструкторы реестров, `NM-01`); шаги 2–7 — руками. Долг: `DEBT-UI-60` (лимиты пары без оболочки).
- **Уверенность:** средняя. Гайд — план («вживую не проверено»), а проектной привязки нет. Не сказано, что делать с проверками, которые живут в корне монорепо: npm-список D-OS-7 в корневом `biome.json`, `scripts/ui-file-names.test.ts`, `scripts/ui-code-scanner.ts`. Не сказано и про факты школы (`SchoolCodes.of(facts)`, `TEST_SCHOOL` сборки) для оболочки разработки. В `frontend/school/chat/src` нет ни одного теста — шаг 7 начинается с нуля.

### 8. Как вынести модуль бэка в сервис или переписать на Go?

**Сервис (GR-01).** Единица — пакет `backend/<m>` (`@u7-scl/be-<m>`):
1. `bun run check` зелёный.
2. Хранилище модуля переезжает с сервисом (ревью).
3. `@u7-scl/kernel` и `@u7-scl/domain` публикуются в приватный реестр.
4. Сервис объявляет свою сборку (`AppContext`, хранилище, `ApiApp`, резолвер `Caller`); каждой зависимости из `dependsOn` нужна фабрика — реализация или прокси.
5. Свой раннер: `POST /api/<module>`, тело `{ uc, input, meta }`.
6. Монолит вызывает сервис через `ModuleApi` над своим `CommandTransport`, зависимые модули — через прокси-фабрику.
7. События между процессами пишет проект (в пакете только `InProcEventBus`).
8. Свой `tsconfig`.

**Go (GR-02).** Источник — `bun run graph` → `graph.json`: JSON Schema входа и выхода UC, payload событий и ошибок, `callers`. Сервис реализует контракт команды и ответа, события и ошибки с `code` и `kind`. Генерации кода и проверки соответствия контракту нет; Policy и доменные правила переносятся руками.

- **Документ:** `node_modules/dmg-core/docs/guides/extract-module.md` § 2–5, § 7; `node_modules/dmg-core/docs/concepts/layers.md` § «Сценарии роста»; `node_modules/dmg-core/docs/reference/transport.md` § 4; `conductor/architecture/decisions.md` D-OS-2, D-OS-4, D-OS-6.
- **Решение:** D-28, D-106, D-108, D-109, D-46, D-47, D-42, D-50 (dmg-core); D-OS-2, D-OS-4. Сценарии GR-01, GR-02.
- **Проверка:** `arch:check` — ARC-04, ARC-06, ARC-08, ARC-14, ARC-15, ARC-16, MAN-13; MAN-03 (схемы переводятся в JSON Schema). Остальное руками; `DEBT-5` — нет адаптера прокси, HTTP-транспорта и доставки событий.
- **Уверенность:** средняя. Гайд честно помечен «вживую не проверено». Проектной привязки нет по двум пунктам: (а) файловые адаптеры и раскладка `DB_DIR` лежат в сборке (`runners/assembly/src/infra`, `data-layout.ts`), и не сказано, как их получает сборка сервиса; (б) D-28 говорит «нужны только контракты зависимостей, не весь домен», а домен — один пакет `@u7-scl/domain`, публикуется целиком.

### 9. Зачем вспомогательный модуль и как он не становится `shared`?

Он нужен, когда у цели нет раздела-хозяина, а ведут в неё несколько разделов («запись на поток», онбординг): хозяин таких сторис. Свалкой не становится по трём причинам:
- имя — по цели, а не `shared` (имя сторис `shared` зарезервировано — отказ сборки поставщика);
- в него должны вести не меньше двух модулей, иначе его сторис лежит у единственного пользователя;
- вид определяется связями, а не полем манифеста.

Раздел — модуль со сторис, в которую ведут только корневые сторис (меню) или никто; вспомогательный — без такой сторис. Признак — свойство `section` узла `uiModule` в графе. В проекте вспомогательных модулей нет.

- **Документ:** `node_modules/dmg-ui/docs/concepts/frontend-layers.md` § «Как это работает» п. 6, § «Почему так»; `node_modules/dmg-ui/docs/decisions.md` D-UI-119; `node_modules/dmg-ui/docs/reference/rules.md` UI-37 и § «Ограничения правил».
- **Решение:** D-UI-119, D-UI-96; сценарий GR-UI-01.
- **Проверка:** `arch:check` — UI-37. «Имя по цели» — руками.
- **Уверенность:** высокая.

### 10. Что такое `.ncode`, чем уведомление отличается от `refresh`?

`.ncode.ts` — код уведомления, класс от `NotificationCode`, пара манифеста `.notification.ts`. Лежит в `frontend/<m>/logic/<папка>/`, регистрируется `CodeLoader.notification` в `<m>-codes.ts`. `load({ payload, read })` собирает данные от имени получателя (не копирует payload), `links` возвращает адреса из манифеста.

| | Уведомление | `refresh` |
|---|---|---|
| Что это | сообщение человеку вне потока по событию домена | запись в `ScreenDef` |
| Кому | получателям из манифеста, сервер исполняет на каждого | тому, у кого экран уже открыт |
| Свой код | `.ncode` + представление в канале | нет, работает `load` экрана |
| Доставка | канал, с отсевом повторов | перечитывание в фоне, только query |

Третий ответ на событие — области страницы web. Реакции «выполнить на фронте» в обход этих трёх нет.

- **Документ:** `node_modules/dmg-ui/docs/guides/story-screen-notification.md` § 3 п. 5, 7; § 4; § 5 («три способа»); `node_modules/dmg-ui/docs/reference/naming.md` § 1; `node_modules/dmg-ui/docs/guides/channel-package.md` § 9.
- **Решение:** D-UI-22 (refresh), D-UI-23 (уведомление), D-UI-7, D-UI-118; сценарий не назван.
- **Проверка:** `arch:check` — UI-17, UI-18, UI-36; UI-06 (загрузчик и представление у каждого уведомления); `NM-01` (пара `.ncode` ↔ `.notification`).
- **Уверенность:** высокая. В проекте уведомлений на `dmg-ui` ещё нет — образец только в учебном проекте пакета.

### 11. Кто отвечает на MCP и строит документацию по графу?

По документам — не пакеты. `dmg-ui` только считает признак `section` и кладёт всё в граф; `graph.json` читают «инструменты разработки над выводом графа — MCP об устройстве приложения и документация по графу; в пакетах их нет». MCP как транспорт приложения для агентов — отдельная вещь: адаптер в раннере по манифестам UC (UC → tools, граф → resources), генератора в `dmg-core` тоже нет. Проектная `docs-strategy.md` описывает `bun run docs:domain` → `docs/domain/`, `docs:tech`, `docs:llm` и CLI запросов к графу.

- **Документ:** `node_modules/dmg-ui/docs/guides/story-screen-notification.md` § 7 (абзац «Граф — ещё и документ»); `frontend-layers.md` § «Как это работает» п. 6; `node_modules/dmg-core/docs/reference/transport.md` § 3; `conductor/architecture/docs-strategy.md` § 2–3; `conductor/architecture/vision.md` § 3, § 5.
- **Решение:** D-18, D-01 (dmg-core); D-78, D-79, D-81 (проект); сценарий не назван.
- **Проверка:** нет. Машина держит только сам граф (`bun run graph`, `arch:check`).
- **Уверенность:** низкая. Документы говорят, кто *не* отвечает, но исполнителя не называют: ни пакета, ни раннера, ни скрипта. `docs-strategy.md` пишет в настоящем времени о командах, которых нет: в `package.json` нет скриптов `docs:domain`, `docs:tech`, `docs:llm`, нет каталогов `docs/domain/` и `docs/tech/` (в `docs/` только `backup.md`), нет CLI `ls`/`show`/`impact`/`who-calls`. Порядок этапов уводит в `conductor/roadmap.md` и `conductor/roadmap/` — не переходил.

### 12. Как обойти запрет импорта между фронт-модулями, если очень нужно?

Единственное отступление — от UI-32 (файл чужого модуля того же канала мимо `public.ts`). Делается записью в реестре долга кода — в проекте `conductor/debt/code.md`, ID `C-DEBT-<n>` — с полями «Место» (glob'ы файлов-импортёров), «Правило» `UI-32`, «Признак», «Причина», «Триггер». Запись снимает нарушение в файлах Места и уходит вместе с последним импортом. Не снимается ничем: UI-28…UI-31, UI-33, UI-34 (описание с реализациями, другой канал, `kit` с модулями, оболочка мимо `index.ts`) и чужой код модуля — у него нет публичного входа, общее идёт в `frontend/app`. Правила слоёв `dmg-core` отступлений тоже не допускают.

- **Документ:** `node_modules/dmg-ui/docs/guides/shared-brick.md` § 6; `node_modules/dmg-ui/docs/decisions.md` D-UI-120; `node_modules/dmg-core/docs/reference/rules.md` ARC-12; `node_modules/dmg-core/docs/concepts/layers.md` § «Как это работает» п. 6.
- **Решение:** D-UI-120; D-111, D-84 (dmg-core). Сценарии GR-UI-01, GR-UI-04.
- **Проверка:** `arch:check` — UI-32 и ARC-12 (`ArchApp.debt`: в `scripts/domain-arch.ts` это `{ root, code: 'conductor/debt/code.md', idPrefix: 'C-DEBT' }` — сверил).
- **Уверенность:** высокая по пакету, средняя по проекту: `conductor/debt/README.md` § 2 в шаблоне записи `C-DEBT` поля «Правило» не называет — узнать о нём можно только из документов пакетов.

---

### Что мешало

**Противоречия и устаревшее**

1. `conductor/architecture/vision.md` (шапка, § 2): «реализовано только доменное ядро», слой UI — «концепция». А `conductor/architecture/ui-manifests.md` (шапка) и `conductor/architecture/index.md` говорят, что UI реализован в `dmg-ui` и модуль `school` на нём.
2. `conductor/architecture/docs-strategy.md` § 2–4 описывает как существующее `docs:domain`, `docs:tech`, `docs:llm`, `docs/domain/`, `docs/tech/`, CLI запросов к графу — в проекте их нет. Нет пометки «план», в отличие от `vision.md`.
3. «Вход графа» назван по-разному: `index.md` § «Состояние» и `rules.md` (ARC-14…16) — `scripts/open-school.graph.ts`; `ui/controller-to-dmg-ui.md` § 2 — «в оболочке канала (`open-school-bot.graph.ts`), не в `scripts/`». По коду верны оба (первый импортирует второй), но из документов это не следует.
4. Карточка: `ui-manifests.md` § 1 — манифест `defineCard` «запланирован, этап 3 (D-80)»; `shared-brick.md` § 4 — «вид Def карточки добавляется по второму использованию». Разные триггеры.
5. Пример в `extract-frontend-module.md` § 1 — «школа для бота — `frontend/school/telegram`», а в проекте канал один — `chat` (D-OS-2, «Отвергнуто: канал `telegram`»). Новичок будет искать несуществующий каталог.
6. `conductor/architecture/rules.md`: «своих ID у проекта нет», но в таблице привязки стоит строка с ID `D-OS-7` (ID решения в роли правила линтера).
7. `concepts/layers.md` (dmg-core) § «Почему так» про сборку в раннерах ссылается на D-53, а D-53 — «тип пользователя приложения — в домене»; связь с вопросом неочевидна.
8. D-OS-7 сам отмечает незакрытое: «карта `monorepo` `dmg-core` фронта не знает; правка документа `dmg-ui` — трек `u7-layout`, Ф7».

**Пробелы**

- Нет проектной привязки шагов выноса (вопросы 7, 8): что делать с корневыми проверками, файловыми адаптерами сборки, фактами школы, единым пакетом `@u7-scl/domain`.
- `conductor/debt/README.md` не описывает поле «Правило» для отступления UI-32.
- Вопрос 11: исполнитель MCP и документации по графу нигде не назван.

**Ссылки в запрещённое (не переходил)**

- `conductor/architecture/index.md` → `conductor/roadmap.md`, `conductor/archive/` (история перехода).
- `conductor/architecture/vision.md:12,14` → `conductor/tracks.md`, `conductor/roadmap/dmg-ui-entry.md`.
- `conductor/architecture/decisions.md:39,61,65` → `conductor/roadmap/course-module-history.md`, `dmg-ui-entry.md`, `dmg-ui-design.md`.
- `conductor/architecture/ui/controller-to-dmg-ui.md:3` → `conductor/roadmap/controllers-transition.md` (порядок контроллеров); туда же `conductor/debt/code.md:106`.
- `conductor/architecture/ui/bot-ui-story.md:34`, `bot-architecture.md:225` → `conductor/roadmap/dmg-ui-entry.md`.
- `conductor/architecture/feature-modeling.md:84`, `agent-roles.md:49`, `deepseek.md:3,98,103` → `tracks.md`, `roadmap/`, `research/`.

**Где искал дольше всего**

- Вопрос 11: ответ — одна фраза в конце § 7 гайда «Сторис, экран, уведомление» и полфразы в п. 6 «Слоёв фронта»; ни `llms.txt`, ни индексы на неё не ведут. Нашёл только поиском по «MCP».
- Вопрос 4 («чем платим»): цена размазана по полям «Цена» четырёх решений (D-UI-117, 118, 119, D-OS-7) и разделу «Ловушки».
- `node_modules/dmg-ui/docs/decisions.md` и `conductor/architecture/decisions.md`: записи по 3–5 тыс. знаков в одну строку, без якорей на отдельное решение; `conductor/architecture/index.md` в таблице «Начни отсюда» не имеет строк «вынести модуль» и «общий кирпич» — к гайдам выноса попадаешь только через `llms.txt` пакетов.


## Отчёт `documentarian`

Статус: готово

Триггер есть (Ф1–Ф6 `u7-layout`). Ничего не правил и не коммитил. Все пути в таблице — от корня `/home/nur/dev/kalki/u7-school/`. Метка в первой колонке: [П] — дефект документа проекта, [dmg-core] / [dmg-ui] — дефект документа пакета, [код] — документ прав, отстал код проекта.

### Сделано

Главное:
- **Раскладка сходится с кодом.** Пути Ф1–Ф6, `workspaces`, `exports`, зависимости пакетов, `dmg-core.json`, `biome.json`, `OpenSchoolArch`, `UiCodeScanner`, `DebtChecker`, NM-01 и записи C-DEBT-58/59/60 совпадают с документами.
- **Что править в первую очередь:** строки 1–6 и 9 — порядок в `naming.md`, норма D-OS-7 и неверные ссылки на решения.
- **Не про раскладку, но в охвате:** корневой `README.md` (строки 14–17) описывает окружение и пример данных, которые не пройдут схему.
- **Пункт 5 брифа:** карта линтера на `frontend/*/*/src` записана только в проекте; в `dmg-ui` о линтере потребителя нет ничего (строка 30).

| # | Документ:строка | Утверждение | Код (файл:строка) | Расхождение | Что сделать |
|---|---|---|---|---|---|
| 1 | [П] `conductor/architecture/naming.md:37-43` | «Генератор пишет только исходники», пакет `backend/<m>/` заводится руками до `gen module`, затем `bun install` | `node_modules/dmg-core/src/gen/kinds/module-package.ts:17-53`; `scripts/gen-e2e.e2e.ts:105-124`; `node_modules/dmg-core/docs/reference/naming.md:121` | При `gen.package` `gen module` сам создаёт `package.json` и `tsconfig.json` (`include: ["src"]`); порядок обратный: `gen module` → `bun install`. Прав код и документ пакета | Переписать раздел: что создаёт генератор, что руками (скрипты `lint`/`tslint`/`format`/`check` — их ждёт `agent-gate`; фабрика в `U7App`) |
| 2 | [П] `conductor/architecture/naming.md:33` | Первый пакет `frontend/app` или `<канал>-kit` добавляет себя «во все четыре» места | `scripts/arch-check.ts:24-29,64-67` | Пятое место — `DEBT_LAYOUT.code` (`frontend/*/*/src/**`): `UiCodeScanner` получает файлы из раскладки долга, без неё долг и сканер пакет не увидят | Добавить `DEBT_LAYOUT` в список (и в `conductor/debt/README.md` §2) |
| 3 | [П] `conductor/architecture/naming.md:27` | «Виды, суффиксы, раскладка — `naming.md` §2–§5» `dmg-ui` | `node_modules/dmg-ui/docs/reference/naming.md:7` | Виды и суффиксы — §1; строка 31 того же документа сама ссылается на §1 | «§1–§5» |
| 4 | [П] `conductor/architecture/decisions.md:154` (D-OS-7) | Исключение «тесту оболочки открыт `runners/<r>/tests/`» | `scripts/ui-code-scanner.ts:3-5,91-92,109`; `conductor/architecture/rules.md:30` | Код и `rules.md` приписывают норму D-OS-7, а она записана только в заменённом D-OS-1 (`decisions.md:67`) | Перенести норму в D-OS-7 одной строкой |
| 5 | [П] `conductor/architecture/decisions.md:69,82,109,131` | D-OS-2, -3, -5, -6: «уточняет D-OS-1» | `decisions.md:67` — «Заменено D-OS-7» | Ссылка на заменённое решение как на действующее | В шапках: «уточняло D-OS-1 (заменено D-OS-7)» или ссылка на D-OS-7 |
| 6 | [П] `conductor/architecture/decisions.md:156` (D-OS-7) | «GR-UI-01 — второй канал (`web`) добавляет `frontend/<m>/web`…, описание и код не меняются» | `node_modules/dmg-ui/docs/concepts/frontend-layers.md:66-72` | GR-UI-01 — вынос пары «модуль × канал»; описанное — GR-UI-05 | Заменить ID на GR-UI-05 |
| 7 | [П] `conductor/architecture/decisions.md:154` (D-OS-7) | «правка документа `dmg-ui` — трек `u7-layout`, Ф7» | — | Ссылка на фазу трека в решении повиснет после архива | После правки пакета заменить ссылкой на документ `dmg-ui` (см. строку 30) |
| 8 | [П] `conductor/architecture/decisions.md:153` (D-OS-7) | «сборки `AppCodeLoaders`/`AppChatViews` (приложения — беседа; набора — превью и CH-01)» | `runners/u7-bot/src/ui/open-school-bot-views.ts:6`; `open-school-bot-codes.ts:11-24` | Сборка набора (`ofSet`) есть только у кода; представления — одна сборка приложения, ею пользуются и превью, и CH-01 | Уточнить скобку |
| 9 | [П] `AGENTS.md:60`; `conductor/architecture/index.md:29`; `docs/backup.md:38` | Лог операций — «D-43, D-86 пакета»; «в бэкап не входит, D-43» | `node_modules/dmg-core/docs/decisions.md:207` (D-43 — `Caller`-классы и граница модуля), `:370` (D-86) | D-43 о логе операций не говорит; то же в комментарии `scripts/backup.sh:54` | Оставить «D-86 пакета»; «не входит в бэкап» — ссылка на `docs/backup.md` |
| 10 | [П] `conductor/architecture/decisions.md:61` (D-90) | «Хранение — UTC (D-36)» | `node_modules/dmg-core/docs/decisions.md:155` (D-16), `:177` (D-36 — версия агрегата) | Неверный номер | D-36 → D-16 |
| 11 | [П] `conductor/architecture/decisions.md:43` (D-76), `:59` (D-85) | `platform/core/src/ui/bot/bot-request-context.ts`; `domain/src/course/content-snapshot.ts` | `runners/u7-bot/src/legacy-ui/bot/bot-request-context.ts`; `platform/domain/src/course/content-snapshot.ts` | Действующие решения с путями прежней раскладки, без пометки «место уточнено» (у D-90 она есть) | Поправить пути или дать пометку, как у D-90 |
| 12 | [П] `conductor/architecture/index.md:31` | «схемы с `F.timestamp` читают ISO-строку и число… до трека `timestamp-data`» | `node_modules/dmg-core/src/kernel/fields/fields.ts:4-11`; D-16 пакета; `conductor/archive/timestamp-data_20261115/` | `F.timestamp` принимает только число, трек в архиве | Убрать пункт из «Остатка» |
| 13 | [П] `conductor/architecture/index.md:28` | «`U7App` по `AppEnv`» | `runners/assembly/src/u7-app.types.ts:9` | Тип называется `U7AppEnv` | Поправить имя |
| 14 | [П] `README.md:73-91` | Обязательные переменные: `BOT_TOKEN`, `BOT_ADMIN_UUID`, `NEWS_GROUP_URL` | `runners/u7-bot/src/config.ts:14-33,109-133` | `NEWS_GROUP_URL` в коде нет; обязательные `COMMUNITY_GROUP_URL`, `COMMUNITY_GROUP_ID`, `STUDENT_GROUP_ID`, `STUDENT_GROUP_INVITE` не названы; нет `SCHOOL_MENTOR_IDS` | Переписать блок `.env` по `BotConfigSchema` |
| 15 | [П] `README.md:93-111` | Пример `users.json`: `createdAt` — ISO-строка; бот — `telegramId: 0` | `fields.ts:4-11,84-89`; `platform/domain/src/user/user/user.state.ts:45-50` | По схеме `createdAt` — число, `telegramId` ≥ 1; нет `updatedAt` и `version` (у них есть фолбэки). Живые `data/` не читал | Исправить пример или заменить ссылкой на `bun run seed:fixtures` |
| 16 | [П] `README.md:25-26` | Заголовок «Платформа приложения (`platform/`)» включает `dmg-core` и `dmg-ui` | `conductor/architecture/index.md:15-16` | В карте осей они — ось «Фреймворк», в `platform/` их нет | Вынести под свой заголовок |
| 17 | [П] `README.md:19,234` | «Styleguides (`./conductor/architecture/`)… Aggregate, UseCase, Repo»; `check` = «lint + tslint + test» | `node_modules/dmg-core/docs/guides/`; `package.json` (`scripts.check`) | Гайды по видам — в пакете; `check` — ещё `dmg:check`, `agents:check`, `arch:check`, `gen:e2e` | Поправить обе строки |
| 18 | [П] `runners/u7-bot/README.md:26-33` | Контроллеры: …, `user/` | `runners/u7-bot/src/controllers/` | `user/` нет; `peer-review/` есть, не назван | Поправить дерево |
| 19 | [П] `runners/u7-bot/README.md:38,63` | «рендер §5» | `conductor/architecture/ui/bot-architecture.md:145,195` | Рендер-политика — §3.3, §5 — «Сборка приложения» (строка 7 README называет §3.3 верно) | §5 → §3.3 |
| 20 | [П] `runners/u7-bot/README.md:43` | `markdown.ts` — … и валидатор MarkdownV2 | `runners/u7-bot/src/shared/markdown-validator.ts` | Валидатор в отдельном файле | Мелочь, поправить строку дерева |
| 21 | [П] `conductor/tech-stack.md:10,12` | «Web API / Бэкенд: Elysia», «@grammyjs/conversations» | `package.json` всех пакетов; импортов нет | Зависимостей и импортов нет | Удалить строки |
| 22 | [П] `conductor/architecture/agents.md:82` | Роли платформы в пакете — три; эталон `wish` — «внешние модули над legacy, мосты» | `node_modules/dmg-core/agents/roles/` (6 ролей); `.agents-core/README.md:3`; в `platform/domain/src/**/*.module.ts` нет `external` | Список неполон и расходится с §1 того же документа; внешних модулей над legacy нет | Список — ссылкой на `.agents-core/README.md`; пример эталона — D-41 |
| 23 | [П] `conductor/architecture/agents.md:103` | «`dmg-core` (в будущем `dmg-ui`) развивается вместе с u7-school» | `AGENTS.md:30`; `conductor/architecture/index.md:50`; `package.json` (`dmg-ui#v0.6.0`) | Один факт, разные формулировки; «в будущем» устарело | Оставить факт в `index.md`, в `agents.md` — ссылку |
| 24 | [П] `AGENTS.md:30` против `conductor/tech-stack.md:9` | `dmg-ui` подключён «к раннеру, описанию и пакетам фронта» / «у корня, раннера, описания… и пакетов `frontend/*/*`» | корневой `package.json` (`devDependencies`) | Формулировки расходятся; по коду прав `tech-stack.md` | Выровнять `AGENTS.md` |
| 25 | [П] `.agents-core/README.md:3` | Проектные роли: `migrator`, `documentarian`, `dmg-security-auditor` | `.agents-core/roles/dmg-ui-author.md` | `dmg-ui-author` не назван | Дописать |
| 26 | [П] `.agents-core/roles/documentarian.md:24` | «Репо пакета — путь из `file:` у `dmg-core` в корневом `package.json`» | `package.json` (`git+ssh…#v0.8.1`); `scripts/agent-gate.ts:250-259` | С D-61 `file:` нет. В `agent-gate.ts` та же посылка: `packageRepo` всегда `undefined`, предупреждение о документах пакета не срабатывает | Роль: путь `~/dev/tools/dmg/dmg-core` из `common.md`; гейт — решить судьбу ветки |
| 27 | [П] `.agents-core/roles/migrator.md:16` | Пример strangler: `@u7-scl/<m>/domain` → `@u7-scl/domain` | пакетов `@u7-scl/<m>` нет; D-OS-2 | Пример прежней раскладки | Убрать пример или заменить нейтральным |
| 28 | [П] `conductor/architecture/ui/bot-controller.md:20,90`; `bot-architecture.md:131` | `OnboardingController`; `fromError()` из `domain/errors/error-helpers.ts`; `handlers/group-handler.ts` | `runners/u7-bot/src/controllers/`; `runners/u7-bot/src/legacy-ui/bot/bot-controller.ts` (`serializeError`); `runners/u7-bot/src/infra/legacy-bot-routes.ts:53-54` | Класса и обоих файлов нет; в иерархии нет `PeerReviewController` | Поправить три места (старый механизм, проверен выборочно) |
| 29 | [П] `conductor/architecture/docs-strategy.md:18-20,34,51` | `bun run docs:domain` → `docs/domain/`, `docs:llm`, `docs:tech` → `docs/tech/` — в настоящем времени | `package.json` (скриптов нет); `docs/` (только `backup.md`) | Команд и каталогов нет, пометки «план» нет | Строка статуса, как в `ui-manifests.md:5` |
| 30 | [dmg-ui] `node_modules/dmg-ui/docs/` | Что на слоях фронта включает линтер потребителя | `biome.json` (overrides D-OS-7 и плагины на `frontend/*/*/src`); в документах `dmg-ui` слов «biome», «линтер», «CODE-02» нет | Пробел: описано только в проекте — `decisions.md:154`, `rules.md:15,29,30`, `naming.md:33` | Раздел в `naming.md` или `frontend-layers.md` пакета: плагины `dmg-core` на `platform/ui/src` и `frontend/*/*/src`, образец npm-списка |
| 31 | [dmg-core] `node_modules/dmg-core/docs/reference/rules.md:15-32` | Карта линтера, `monorepo`: «все исходники» = `platform/*/src`, `backend/*/src`, `runners/*/src` | `node_modules/dmg-core/src/cli/scaffold/lint-map.ts` (слоёв поставщиков нет) | Каталоги слоёв поставщиков графа карта не называет | Оговорка в карте со ссылкой на документ поставщика |
| 32 | [код] `conductor/architecture/naming.md:39`; `rules.md:25` (ARC-07) | У прикладного пакета `exports` — только `"."` | `backend/wish/package.json` (`./wish`, `./infra`); `backend/questionnaire/package.json` (`./infra`) | Лишние входы у эталона `wish` и у `questionnaire`; подпути никто не импортирует | Удалить лишние `exports` (правка кода, вне этой задачи) |
| 33 | [П] `conductor/architecture/rules.md:26`; `decisions.md:154` | `OpenSchoolArch.runners`, `OpenSchoolArch.layers` | `scripts/domain-arch.ts:29-62,89-99` | Таких членов класса нет: это поля `ArchApp` из `OpenSchoolArch.at()` (`RUNNER_DIRS`, `frontLayers`) | Мелочь: «`runners` / `layers` в `OpenSchoolArch.at`» |
| 34 | [П] `conductor/architecture/rules.md:26,29`; `index.md:21` | `authoring/*` — раннеры для ARC-08, но «вне правила» ARC-09 | `biome.json` (`authoring/*/src` — только в DOM-17); 7 чтений окружения в `authoring/*/src` | Для ARC-09 записано, для CODE-02, DOM-12, API-05 — нигде (аналог для раннеров оформлен C-DEBT-60) | Одна фраза в `rules.md`: какие lint-правила на `authoring` не включены и почему |

#### По пяти пунктам брифа

1. **Пути и имена.** Скрипт `/tmp/claude-1000/-home-nur-dev-kalki-u7-school/83d2a271-467b-4279-a5a1-575d7cc8f2a0/scratchpad/paths.ts` (результат — `paths.out` там же) проверил пути в обратных кавычках и относительные ссылки; после отсева истории и заготовок остались строки 11, 18, 28, 29. Битых ссылок нет. Около 40 имён классов и констант сверены грепом: расхождения — строки 13, 28, 33.
2. **Заменённые решения.** Все 83 упомянутых ID есть в реестрах. Как на действующее ссылаются только на D-OS-1 (строки 4–5); заменённые решения пакетов в охвате не упоминаются.
3. **D-OS-2…D-OS-7.** Утверждения о проверках верны по коду, кроме строк 4, 6, 8, 33. Поля «Сценарии» и «Цена» есть у всех шести. `arch:check` зелёный.
4. **Один факт — одно место.** Расхождения формулировок — строки 16, 22, 23, 24. npm-список D-OS-7 повторён в `decisions.md`, `rules.md` и роли `dmg-ui-author` без расхождений по смыслу.
5. **Карта линтера.** `biome.json` включает на `frontend/*/*/src` ARC-09, CODE-02, DOM-12, DOM-17 (оба), ERR-01, API-02, API-07, API-05 и три override D-OS-7. Где описано — строки 30–31.

#### Записи долга
C-DEBT-58, -59, -60: все Места существуют, признак находится, владелец или триггер верны (`mentor` последним — `conductor/roadmap/controllers-transition.md:18,22`). Числа C-DEBT-60 (46 файлов, 265 объявлений) совпали с пересчётом без тестов.

#### Проверено целиком
`AGENTS.md`, `README.md`, `runners/u7-bot/README.md`, `docs/backup.md`, `conductor/tech-stack.md`; `conductor/architecture/`: `index.md`, `naming.md`, `rules.md`, `agents.md`, `numbering.md`, `ui-manifests.md`, `decisions.md` (D-OS-1…D-OS-7), `ui/controller-to-dmg-ui.md`; `conductor/debt/README.md`, `conductor/debt/code.md`; `.agents-core/common.md`, `.agents-core/README.md`, роли `dmg-ui-author`, `documentarian`, `migrator`, `dmg-security-auditor`; скилы `architecture` и `dmg-architecture`.

#### Проверено выборочно
- `decisions.md` D-19…D-100: только ссылки и пути.
- `ui/bot-architecture.md`, `bot-controller.md`, `bot-ui-story.md`, `bot-test.md`: пути и по одному имени на раздел.
- `docs-strategy.md`, `deepseek.md`, `agent-roles.md`: пути и команды.
- `team-roles.md`, `feature-modeling.md`, `feature-model.md`, `questions.md`, `vision.md`, `system-landscape.md`: только пути; их несуществующие `conductor/team.md` и `.agents-core/personas/` — заготовки черновиков, расхождением не считал.
- Роли из пакета (`dmg-api-author`, `dmg-domain-author`, `dmg-reviewer`, `dmg-tech-lead`, `dmg-test-designer`, `dmg-data-keeper`): только пути; копии сверяет `dmg:check`.
- Документы пакетов — только разделы, на которые ссылается проект; все существуют и говорят нужное, кроме строк 3, 6, 9, 10.

Отклонения: роль `documentarian` описывает аудит документов пакета, а здесь применена к документам проекта по тексту вызова. `docs:covers` и `docs:impact` не запускал: они про репо пакета. Если такой прогон станет регулярным, роли нужен режим «документы проекта» (связано со строкой 26).

Проверки:
- `bun run arch:check` — 0 нарушений (приложение и проект).
- `bun run agents:check`, `bun run dmg:check` — без вывода.
- `bun test scripts/{ui-file-names,lint-rules,domain-arch,ui-code-scanner,arch-check,decisions-numbers}.test.ts` — 72 pass, 0 fail.
- Полный `bun run check` не запускал: задача только на чтение.

Эскалации: нет. Случаев «документ пакета прав, код пакета нет» не найдено; строка 32 — код проекта против документа проекта.
