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
