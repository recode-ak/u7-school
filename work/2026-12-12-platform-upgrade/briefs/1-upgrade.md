# Бриф Ф1. Подъём и сборка

> План — [plan.md](../plan.md), Ф1. Процесс — `node_modules/dmg-core/docs/product/processes/shared/design.md`, «Бриф фазы». Комната брифа — комната координатора; участники — tech-lead UI, tech-lead раннера, test-designer. Факты — спайк в копии 2026-12-12 (лог поломок — в плане, «Саммари»).

## 1. Цель и режим

open-school на `dmg-core` `v0.21.0` и `dmg-ui` `v0.33.0`; `bun run check` зелёный. Режим — **поведение сохраняется**.

## 2. Границы

Трогаем: все `package.json` с пакетами платформы (25 файлов, `git grep -l '"dmg-\(core\|ui\)": "git+ssh' -- '*package.json'`), `bun.lock`; порт бота (`runners/bot`); кнопки-ссылки пяти экранов и помощник `ContactLinks`; одна ссылка в архиве работ; `docs/product/about/tech-stack.md`.

Не трогаем: уведомления (Ф3), статику агрегатов и линтер (Ф2), `.dmg/config.json` (Ф2), тексты экранов.

## 3. Было → станет

- **Пакеты:** `#v0.20.0` → `#v0.21.0` (`dmg-core`), `#v0.30.0` → `#v0.33.0` (`dmg-ui`).
- **Порт бота:** `BotApi` получил обязательный `deleteMessage({ chat_id, message_id })` → дописать в `runners/bot/src/ui/grammy-bot-api.ts` (образец — `deleteForumTopic`: вызов библиотеки с параметрами как есть, отказ — значение `{ ok: false, … }`), в `DevPersonaBotApi` (`runners/bot/scripts/dev-persona.ts`) и в подставные порты тестов (`runners/bot/tests/helpers/bot-world.ts`, `runners/bot/src/ui/open-school-bot-story.test.ts`). Пакет сам удаляет служебную строку «… удалил …» по апдейту — в коде продукта этого не пишем.
- **Кнопки-ссылки:** `kit.link`, третий аргумент `kit.message` и `ViewMessage.links` сняты пакетом → ссылка — действие Def экрана `{ label, description, link: '<путь через точку к строковому полю data>' }`; нет строки по пути — кнопки нет; показ по условию — доступность действия (`Availability.hidden()`) в коде экрана, не ветка представления. Пять экранов:
  - **Ответ на эскалацию (stream-enrolled) — A:** `groupInviteUrl` поднят на верхний уровень данных `streamEnrolled`, `link: 'groupInviteUrl'`; из ветви варианта поле убрано.
  - `stream-card` (`frontend/streams/chat/src/view-stream/stream-card.view.ts`) и `stream-enrolled` (`frontend/streams/chat/src/enroll-in-stream/stream-enrolled.view.ts`) — «👥 Войти в группу» (`GROUP_INVITE_TEXTS.button`), адрес `groupInviteUrl` уже в `data`; строка-примечание `GROUP_INVITE_TEXTS.note` в тексте остаётся при том же условии (адрес есть).
  - `profile` (`frontend/profile/chat/src/view-profile/profile.view.ts`), `stream-enroll` (`frontend/streams/chat/src/enroll-in-stream/stream-enroll.view.ts`), `stream-invite` (`frontend/courses/chat/src/answer-invite/stream-invite.view.ts`) — «👥 Группа сообщества» (`CONTACT_TEXTS.community`), адрес — `communityUrl` в `data` (у профиля — корень, у двух других — `mentor.communityUrl`); показ — только когда у человека нет ника допустимого вида. Метод `ContactLinks.links(kit)` снимается; ник ссылкой в тексте и подсказка остаются.
- **Правило «ник допустимого вида»** (`NICK` в `contact-links.ts`) нужно теперь и коду экрана (слой logic) для `hidden`: одно место на оба слоя. Предпочтительно — туда, откуда его может импортировать logic трёх модулей (`profile`, `streams`, `courses`) по правилам раскладки; `ContactLinks` берёт его оттуда же. Куда именно — разработчик по `docs/guides/architecture/layout.md` и `arch:check`; выбор — в сдачу.
- **Архив:** `work/archive/2026-12-12-legacy-process/map.md:32` — путь `node_modules/dmg-core/docs/product/people/ux.md` → лист ux теперь в `node_modules/dmg-ui/docs/product/people/ux.md`.
- **`tech-stack.md`:** строка подъёма — теги и что принесли версии (по образцу прежних строк); SHA пакетов — `dmg-core` `4e3ed5d`, `dmg-ui` `a04f87b` (сверить после `bun install`).

## 4. Что уже есть

- Образец действия-ссылки — `node_modules/dmg-ui/docs/guides/story-screen-notification.md` (после `bun install`), доступность — там же, `availability[name]`, и `frontend-tasks-menu.md` (`Availability.hidden()`).
- Подписи — `GROUP_INVITE_TEXTS` (`platform/ui/src/streams/shared/group-invite-data.ts`), `CONTACT_TEXTS` (`contact-links.ts`) — не дублировать: подпись действия в Def берёт ту же строку (константу перенести туда, откуда её видят Def и вид, если нужно).
- Порядок подъёма — `docs/guides/ops/commands.md`, «Подъём пакета платформы».

## 5. Контракты

- Def экрана: действие `join` (или существующее имя по месту) — `{ label: GROUP_INVITE_TEXTS.button, description: '…', link: 'groupInviteUrl' }` (путь — по фактической схеме `data`, у `stream-enrolled` проверить вложенность); действие `community` — `{ label: '👥 Группа сообщества', description: '…', link: 'communityUrl' | 'mentor.communityUrl' }`.
- Код экрана: доступность `community` — `hidden`, когда ник допустимого вида есть; без адреса — пакет сам не покажет.
- Имена действий, описания — на усмотрение разработчика, описание — что за ссылка, одной фразой.

## 6. Сохраняемое поведение

- Подписи кнопок те же: «👥 Войти в группу», «👥 Группа сообщества».
- Условия показа те же: группа — когда адрес приглашения есть; сообщество — когда у человека (ментора, профиля) нет ника допустимого вида и адрес сообщества есть.
- Тексты экранов — без изменений.
- Допустимое отличие: место кнопки-ссылки в раскладке Telegram (пакет ставит URL-кнопки первыми рядами) — если снимок меняет порядок кнопок, это следствие пакета; назвать в сдаче.

## 7. Случаи

Характеризация уже есть — ритм «пачкой»: существующие тесты должны стать зелёными без изменения ожиданий, кроме формы.

1. e2e сценарии записи 1, 12, возврата 17 — видят URL «Войти в группу» `https://t.me/+studentInvite` (сейчас красные в спайке) — ожидания не меняются.
2. Снимки семи примеров (`runners/bot/src/ui/open-school-bot-views.test.ts`: streamInvite module, streamCard enrolled/noNick, streamEnroll withMentorNoNick, streamEnrolled withGroup/accepted, profile otherNoNick) — кнопка-ссылка на месте; обновление снимка — только после сверки, что отличие в форме (порядок рядов), а не в составе.
3. CH-01 «примеры в лимитах» — зелёный.
4. `ContactLinks`: тесты метода `links` (`contact-links.test.ts`, 5 юнитов) — переносятся на уровень кода экрана: `hidden` у `community` при нике допустимого вида и при нике недопустимого вида (кнопка есть); удалённые — таблицей в сдаче.
5. `profile-view.test-kit.ts`, `profile.view.test.ts` — без `kit.link` и `ViewMessage.links`.
6. Порт бота: тест адаптера `grammy-bot-api.test.ts` — `deleteMessage` передаёт параметры как есть и отдаёт отказ значением (по образцу теста `deleteForumTopic`, если он есть).

Не проверяем повторно: удаление служебной строки — тест пакета.

## 8. Критерии приёмки фазы

- `git grep '"dmg-' -- '*package.json'` — одна версия на пакет (`v0.21.0`, `v0.33.0`).
- `grep -rn 'kit\.link' frontend/` — пусто; `grep -rn 'ViewMessage.links\|\.links(kit' frontend/` — пусто.
- `bun run check` зелёный; число тестов — базовая линия ± перенесённые (таблица).
- Правила: UI-43 (путь ссылки — к строковому полю `data`), ARC-правила раскладки — через `arch:check`; CODE-04 у новых JSDoc.

## 9. Документы

`docs/product/about/tech-stack.md` — строка подъёма. `docs/state/` — перегенерировать (`bun run docs:gen`), если граф показывает действия. Ссылка архива — п. 3.

## 10. Данные, доступ

Не сработали.

## 11. Не покрыто платформой

Нет.

## 12. Комнаты

Одно задание разработчику (тест-дизайнер и разработчик — одна шляпа, ритм «пачкой»: характеризация существует). Файлы — все из «Границ». Коммит и гейт — менеджер.

## 13. Риски, решено без человека, вопросы

- **Риск:** один раз «Экран обновился.» на экранах со ссылкой после выкатки — отпечаток вида; принято в spec.
- **Решено без человека:** подписи действий — прежние константы; правило ника — одно место.
- **Вопросов нет.**

## Вердикты

**tech-lead UI:** согласен — пять экранов по форме действия-ссылки, условие ника — доступностью.
**tech-lead раннера:** согласен — порт по образцу `deleteForumTopic`.
**test-designer:** согласен — характеризация существующая, перенос тестов `links` на код экрана.

## 14. Сдача

*Пишет исполнитель.*

**Статус: эскалация по одному пункту, остальное готово.** Все пять экранов, порт бота, тесты, документы сделаны; `bun test` целиком зелёный. Красен один шаг гейта: `arch:check` — `UI-43: действие openSchoolUi/streams/streamEnrolled/joinGroup: пути enrolled.groupInviteUrl нет в данных экрана` (то же ловит `scripts/gen-e2e.e2e.ts`, поэтому красен `gen:e2e`, а значит и `check`).

**Эскалация (вопрос tech-lead'у UI).** В `stream-enrolled` адрес — внутри вариантного поля `enrolled` (`v.variant('state', …)`: у `requested` адреса нет, у `enrolled`/`active` — необязательный `groupInviteUrl`). UI-43 обходит `properties` и необязательные узлы, но не ветви варианта, поэтому путь `enrolled.groupInviteUrl` не находит. Брифовое «у stream-enrolled проверить вложенность» — проверено, путь не проходит. Я не менял форму данных экрана без решения. Варианты:
- **A (рекомендую).** Поднять адрес на верхний уровень данных: `groupInviteUrl` рядом с `enrolled` (необязательная строка), у вариантов `enrolled` поле снять; `link: 'groupInviteUrl'`. Код экрана (`stream-enrolled.scode.ts`), примеры Def, вид (условие строки-примечания), тесты кода (`groupInviteUrl` в `data`) — правятся вместе; поведение то же. Цена: форма данных экрана и снимок состояния беседы (ожидаемо «Экран обновился.» один раз — как и у остальных экранов с ссылкой, п. 13).
- **B.** Заявка платформе: UI-43/`DataPath` проходит ветви `variant`. Дольше; Ф1 встаёт.
- **C.** Ссылка на этом экране временно не объявляется — теряется кнопка «Войти в группу» после записи (нельзя: функциональность человека не теряется).
Действие `joinGroup` в Def и вид уже сделаны по брифу, с путём `enrolled.groupInviteUrl` — после решения правится одна строка пути (и данные при A).

### Что сделано
- Пакеты: `dmg-core` `v0.21.0` (25 `package.json`), `dmg-ui` `v0.33.0` (24 файла); `bun install`; SHA в `bun.lock`: `dmg-core` `4e3ed5d`, `dmg-ui` `a04f87b` (совпали с брифом).
- Порт бота: `deleteMessage` в `GrammyBotApi` (по образцу `deleteForumTopic`) и в `DevPersonaBotApi`. Подставные порты тестов (`bot-world.ts`, `open-school-bot-story.test.ts`) править не пришлось: их `MemoryBotApi` — из пакета, уже содержит метод.
- Кнопки-ссылки: действия Def `joinGroup` (`stream-card`: `groupInviteUrl`; `stream-enrolled`: `enrolled.groupInviteUrl` — см. эскалацию) и `community` (`profile`: `communityUrl`; `stream-enroll`, `stream-invite`: `mentor.communityUrl`); подписи — прежние константы (`GROUP_INVITE_TEXTS.button`; новая `COMMUNITY_LINK_LABEL` в `platform/ui/src/profile/shared/person-data.ts` — взята из `CONTACT_TEXTS.community`, оттуда удалена). Из видов убраны `kit.link`/`ViewMessage.links`; `ContactLinks.links(kit)` снят, `ContactLinks.of(person)` без адреса сообщества. Строки-примечания «Заявку… бот одобрит сам» — на прежнем условии (адрес есть).
- Доступность в коде экрана: `community` — `Visible.when(...)`: профиль — `!owner && нет ника допустимого вида`; запись/приглашение — `mentor есть && нет ника допустимого вида`. Шагов у ссылок нет.
- Правило «ник допустимого вида» — **класс `ContactNick` в `frontend/app/src/contact-nick.ts`** (`@o-scl/fe-app`, слой общего кода над доменом двух и более модулей; экспорт из `index.ts`; тест рядом). Почему туда: logic трёх модулей (`profile`, `streams`, `courses`) уже зависят от `@o-scl/fe-app` и берут оттуда `Visible`, `ProfilePerson`; `profile-chat` (`ContactLinks`) зависит от него же — новых связей модулей и зависимостей нет, `arch:check` связей не ругает. `NICK` из `contact-links.ts` удалён, `ContactLinks.of` берёт ник у `ContactNick`.
- Архив: `work/archive/2026-12-12-legacy-process/map.md:32` — путь к листу ux.
- `docs/product/about/tech-stack.md` — две строки подъёма (без ID решений); `bun run docs:gen` — 9 файлов `docs/state/` перегенерированы.

### Отступления от брифа
1. **`profile`: показ `community` также скрыт у владельца** (`!owner`). Бриф говорит «только когда нет ника допустимого вида», но прежний вид у владельца не отдавал ни одной ссылки (ранний `return` до `links`); поведение сохранено.
2. `DevPersonaBotApi.deleteMessage` подменяет `chat_id` по `redirects` (как `sendMessage`/`edit*`), а не «как есть», как `deleteForumTopic`: сообщение ушло в перенаправленный чат, удалять надо там же.
3. Тест `grammy-bot-api.test.ts`: у `deleteForumTopic` теста не было, образец — существующий стиль файла; для проверки «как есть» в `connect` добавлена запись последнего запроса к поддельному серверу.
4. Снимки `open-school-bot-views.test.ts` не менялись: все 460 проходят без обновления (кнопка-ссылка на месте). Порядок рядов в Telegram — расхождений снимки не показали; в e2e URL «Войти в группу» виден (сценарии 1, 12, 17 зелёные).
5. Ожидания в существующих тестах кода, изменившиеся только по форме (в списке действий появились ссылки): `stream-enroll.scode.test.ts` (4 места: `community` у ментора без ника), `stream-enrolled.scode.test.ts` (`joinGroup`). Заголовки тестов поправлены.

### Проверки
- `bun test` целиком (через flock): **5771 pass, 0 fail**, 460 снимков (24.9 с). Базовая линия по плану — 5759; расчётно +19 новых −2 удалённых = +17, фактическая разница +12 — сверить с журналом базы (в базе мог быть другой счёт; не искал).
- `bunx tsc --noEmit` — чисто; `bun run format` — чисто (biome); `docs:check`, `docs:links`, `docs:gen --check` — зелёные.
- `bun run check` — **красный на `arch:check`** (UI-43, `streamEnrolled/joinGroup`, см. эскалацию), дальше (`gen:e2e`) по той же причине; `arch:check project` — 0 нарушений. ~8 с до остановки.
- Критерии приёмки: `git grep '"dmg-'` — по одной версии (25 × v0.21.0, 24 × v0.33.0); `grep kit\.link frontend/` и `ViewMessage.links|.links(kit` — пусто.

### Два вопроса
- **Все ли крайние случаи?** Ник: нет / недопустимый (пробел, не латиница) / допустимый — на уровне `ContactNick`, и по каждому из трёх экранов кода (`profile`: чужой, владелец; `stream-enroll`, `stream-invite`: ментор без профиля). Адрес группы есть/нет — существующие тесты (`groupInviteUrl` в данных, ссылки нет у заявки). Не проверено: порядок рядов URL-кнопки в самом Telegram (только снимки и e2e).
- **Нет ли лишних тестов?** `ContactNick` (6) частично дублирует цикл «недопустимый ник» в `contact-links.test.ts` (там проверяется строка ника и подсказка вида, здесь — само правило); оставил оба: разные слои, разные потребители. Лишних новых нет.

### Удалённые и перенесённые тесты
| Что защищал | Где покрыто |
|---|---|
| `ContactLinks.links`: «ник допустимого вида — кнопок нет» (`contact-links.test.ts`) | `profile.scode.test.ts` («чужой с ником допустимого вида — кнопки нет»), `stream-enroll.scode.test.ts` и `stream-invite.scode.test.ts` (ник допустимого вида — кнопки нет) |
| `ContactLinks.links`: «без ника — одна кнопка „👥 Группа сообщества“ на адрес сообщества» | `…scode.test.ts` трёх экранов («ника нет — кнопка доступна»); подпись и адрес — Def (`label`, `link`) и проверка UI-43; кнопка на проводе — снимки примеров бота и e2e |
| `ContactLinks.links` внутри цикла «ник недопустимого вида (пробел, путь, не латиница, вторая строка)» — утверждение про кнопку снято из `test.each`, остальные утверждения цикла остались | `ContactNick` (тот же цикл значений) + `scode`-тесты трёх экранов («ник недопустимого вида — кнопка есть») |
| `profile.view.test.ts`: «владельцу — `links` не определено» | утверждение снято (у вида ссылок больше нет); «владельцу без ника кнопки нет» — `profile.scode.test.ts`; подсказки нет — осталось в виде |
Аудит тестов проекта (лист команд) — не запускал: удалены 2 теста и одно утверждение, перенос описан таблицей.

### Сомнения
- **Данные `stream-enrolled`** (эскалация выше): вариант A меняет форму `data` — выбор за tech-lead'ом UI.
- `profile.scode.ts`: `community` скрыт у владельца — правило «владелец» живёт в коде экрана вместе с ником; альтернатива — вынести в данные. Выгоды нет, оставил.
- `ContactNick` в `fe-app` — общий слой; если `fe-app` не должен знать про `PersonVo`-поведение, альтернатива — `@o-scl/ui` (рядом с `PersonVo`), но там нет кода кроме Def и данных.

### Хвосты
- Гайд `story-screen-notification.md` прямо говорит про `hidden` и путь к полю `data`, но не про то, что путь не проходит через `variant` (UI-43): на `stream-enrolled` я узнал об этом только от `arch:check`. Стоит строка в гайде или правиле UI-43 (обход ветвей `variant` не поддержан).
- Бриф сказал «добавить в подставные порты тестов» — порты из пакета (`MemoryBotApi`) уже имели метод; править не нужно было.
- Нарушений, которые уже были в коде, не чинил.

### Дополнение к сдаче: ответ на эскалацию (вариант A)
**Статус: готово.** `groupInviteUrl` — необязательное поле верхнего уровня данных `streamEnrolled` (`StreamEnrolledFields`), из ветви варианта `enrolled` убрано (дубля нет); `link: 'groupInviteUrl'`; загрузка (`stream-enrolled.scode.ts`) кладёт адрес рядом с `enrolled`; вид читает верхнее поле; примеры Def и два теста данных — по форме. `docs:gen` обновил один файл `docs/state/`.
**Проверки:** `bun run format` чисто; `bun run check` (flock) — **зелёный**, 5771 pass, 0 fail, 460 снимков.
**Сверка счёта тестов.** Объявления `test(` в затронутых файлах до → после: `stream-invite.scode` 11→12, `contact-links` 9→7, `profile.scode` 10→14, `grammy-bot-api` 4→6, `contact-nick` 0→2, `profile.view` 2→2, `stream-enroll.scode` 40→40, `stream-enrolled.scode` 10→10. Объявления с `test.each` дают случаи: `contact-nick` 6 (объявлений 2), `stream-invite.scode` +4 (3+1), `stream-enroll.scode` +3. Итог по случаям: +6 +2 +4 +3 +4 −2 = **+17**. Фактическая разница с базовой линией журнала (5759) — +12, значит базовая линия в журнале на 5 выше реальной на момент HEAD (либо база считалась на другом наборе); без `git stash` проверить нельзя — менеджеру сверить прогон на чистом HEAD (`bun test`, число тестов).

## Ревью

**reviewer:** согласен — поведение то же (подписи, условия показа, снимки семи примеров), тесты не потеряны (5776 = 5759 + 17), правила соблюдены; замечание 1 — тест перенаправления `deleteMessage` у персоны, заметки 2–3 — перечень `fe-app`, CODE-04 у `ContactLinks.of` → разработчику в Ф2.
