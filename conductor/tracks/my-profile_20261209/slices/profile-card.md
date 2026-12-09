# Бриф среза: profile/profile-card

Фаза 8 трека `my-profile_20261209`, режим «Стандарт»: первый экран нового UI-модуля `profile`; станет образцом для Ф9 (окна, «Отзывы»), Ф10 (сообщения), Ф11 (входы из модулей). Ссылки `файл:строка` — на HEAD `fb3cca8fd`. Граф до среза: 656 узлов, 1140 рёбер (`bun run graph`).

Решение по уровням тестов: у каждого поведения один уровень-владелец (`dmg-core` testing.md § 3, § 5.1; `dmg-ui` `story-screen-notification-run.md` § 9). Не тестируем:
- правило имени и его границы (`user-name.test.ts`, Ф1); поведение `renameUser`/`setTimeZone` (UC-тесты Ф1);
- приём и отказ `picklist`, схему входа, пределы поля, поведение мастера формы и показа замечания (фреймворк, TST-09);
- свойства Def (`visible`, `callers`, `type`), состав модуля, набора, приложения и графа (`docs/state`, DOC-11, `arch:check`); `scripts/ui-app-test-scanner.test.ts` запрещает читать Def как данные;
- payload и тексты чужого уровня (домен, `peer-review`); сам `kit.link` и `TextBuilder`;
- дубль «состав дверей меню» на двух уровнях.

Ссылки «Р-N», «Q-N», «бриф» в коде и тестах запрещены (CODE-04); `D-NN` — в первом предложении JSDoc; типы — в `*.types.ts`; ООП: класс с зоной ответственности, свободная функция — только с обоснованием.

## Расхождения spec и плана с кодом

1. **Кнопки карточки в Ф8.** ФР-6 называет «📥 Отзывы мне/Отзывы» и кнопки окон достижений, но экраны этих кнопок — Ф9. Карточка Ф8 имеет действия владельца «✏️ Имя», «⚙️ Настройки» и кнопки-ссылки связи; «Отзывы» и окна добавляет Ф9, «Написать через бота» — Ф10 (раздел «Расширяемость»).
2. **Имя экрана `settings`** (spec ФР-5, план Ф8). По правилу префикса модуля (`process/naming.md`, «Фронт») Def — `ProfileSettingsScreenDef` (`profileSettings`); в spec «экран settings» — рабочее название.
3. **«Имя сохранено» (ФР-4).** У действия экрана нет штатного текста успеха (`ScreenDef` не имеет `reply`; он есть только у действий уведомлений). Текст выхода (`label` + `description` из `exits`) беседа показывает первым абзацем перед видом (`node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-replies.ts:161-172`, `channel-package.md` § 4, строка `exited`) — берём его (Р-6).
4. **`visible: true`.** План Ф8 про него молчит, но `user-name.md` Р-11 передал Ф8 включение у `renameUser`, `setTimeZone`, а `agents.md` § 5 — «`visible: true` ставится в фазе экрана-потребителя (UI-11)». В Ф8 экран зовёт ещё `getUser`, `getUserStudy`, `getUserReviewStats`, поэтому правка Def — пять UC (раздел «Было → станет», домен). `getUserMentoring`, `listReviewsAbout`, `sendMessage` остаются без `visible` до Ф9/Ф10.
5. **`ux-profile.md` частично устарел** (сжат оркестратором до решений 7, 9–11): кнопка «📊 Сводка» и статусы «учится / завершил(а) / участие закончено» заменены окнами достижений (Ф9) и исходом как есть (решение 7); «роли» на карточке — не достижения (ФР-7); «часовой пояс в карточке не показываем» — верно, в карточке его нет.
6. **Приёмка Ф8 про `students.json` снята.** Прод (2026-12-09, чтение с разрешения): 104 записи, 1,9 МБ — ниже триггера C-DEBT-80 (`summary.md:92`, `roadmap/debt/code.md:143-149`). Кэш и индекс до экрана не нужны; предложение «не звать тяжёлое лишний раз» — Р-4.
7. **`listModules` и `limit`.** `limit` режет до отбора видимых (`backend/course/src/module/uc/list-modules.uc.ts:21-23`): `limit: 1` даёт ложное «автора нет». Для флага «автор» `limit` не используем (Р-4).
8. **Оболочка в границах.** Новые сторис, реестры кода и представлений подключаются в `runners/u7-bot/src/ui/open-school-bot.ui-app.ts:76`, `open-school-bot-codes.ts`, `open-school-bot-views.ts` (генератор их не правит, а печатает «Подключи …»). Меню проверяют существующие тесты вне модуля `home`: `runners/u7-bot/src/ui/open-school-bot-home.test.ts:100-112,185`, `runners/u7-bot/tests/e2e/stale-buttons.e2e.test.ts:33-34`.
9. **Приветствие «Привет, Без имени!».** `frontend/home/logic/src/open-menu/home-menu.scode.ts:63` берёт `view().name` как есть: у временного имени получилась бы эта строка. Правка — в границах среза (Р-11).

## Границы

**Создаётся:**
- Описание: `platform/ui/src/profile/` — `profile.ui-module.ts`; `view-profile/{view-profile.story.ts,profile.screen.ts}`; `edit-profile/{edit-profile.story.ts,profile-settings.screen.ts}`; `shared/{person-data.ts,study-data.ts,achievement-data.ts,time-zone-data.ts}`.
- Код: `frontend/profile/logic/` — `profile-codes.ts` (класс `ProfileCodes`), `profile-facts.types.ts`, `profile-subject.types.ts`, `time-zone-choices.ts`, `view-profile/{profile.scode.ts,profile-achievements.ts}`, `edit-profile/profile-settings.scode.ts`, `profile-world.test-kit.ts`, `profile-test-set.test-kit.ts`.
- Канал: `frontend/profile/chat/src/` — `view-profile/profile.view.ts`, `edit-profile/profile-settings.view.ts`, `shared/{contact-links.ts,study-outcome-text.ts}`, `public.ts`.
- Общее: `frontend/app/src/person-label.ts` (+ экспорт в `index.ts`).
- Пакеты (генератор): `frontend/profile/{logic,chat}/{package.json,tsconfig.json}`; руками — `exports` `"./public"` у chat, зависимости по импортам (ARC-14).
- Тесты — раздел «Сценарии тестов».

**Правится:**
- `platform/ui/src/index.ts` (маркер `// gen:exports`); `platform/ui/src/open-school-ui.set.ts` (+`ProfileUiModuleDef`); `platform/ui/src/home/open-menu/{home-menu.screen.ts,open-menu.story.ts}`;
- `frontend/home/{logic,chat}` (код, вид, тестовая обвязка);
- `runners/u7-bot/src/ui/{open-school-bot.ui-app.ts,open-school-bot-codes.ts,open-school-bot-views.ts}`, `runners/u7-bot/package.json`, `bun.lock` (`bun install`);
- домен — только `visible: true` в пяти Def: `platform/domain/src/user/user/uc/{get-user,rename-user,set-time-zone}.uc.ts`, `platform/domain/src/stream/student/uc/get-user-study.uc.ts`, `platform/domain/src/peer-review/review/uc/get-user-review-stats.uc.ts`;
- документы — раздел «Документы».

**Не трогать:** `backend/**`, остальной `platform/domain`, `frontend/{streams,mentoring,courses,learning,peer-review,school,questionnaire}` (входы — Ф11, окна и «Отзывы» — Ф9), `node_modules/dmg-core|dmg-ui`, `data/`, `conductor/`; оболочку раннера вне перечисленных файлов (`telegram-guests.ts`, сторож и т.д. — Ф5).

## Решения брифа

Очевидное решено по образцу; «как переиграть» — дёшево, пока Ф9–Ф11 не начаты.

**Р-1. Модуль и сторис.** Модуль `profile`, две сторис. `viewProfile` (старт `profile`, цель «чтобы узнать, кто этот человек, и связаться»; исход `renamed`; `callers: ['user']`). `editProfile` (старт `profileSettings`, цель «чтобы настроить, как приложение показывает мне время»; исходов нет). Признаки сторис по `frontend-layers.md` п. 7: у каждой своя цель и своя запись UC. `leads`: `openMenu` → `viewProfile` → `editProfile`. Старт сторис без списка параметров обязателен: `viewProfile` принимает `userId?`, значит Ф11 ведёт на `ProfileScreenDef.at({ userId })`. Переиграть: слить `profileSettings` в `viewProfile` (экран родительской сторис).

**Р-2. Свой и чужой — один экран.** `params: v.strictObject({ userId: v.optional(F.uuid(...)) })`. Цель = `params.userId ?? subject.uuid`; `owner = цель === subject.uuid` (явный свой `userId` тоже владелец — одно правило, один тест). Строки одинаковы по построению: данные не зависят от `owner`; от `owner` зависят только две вещи — строка «Так твой профиль видят другие» и доступность действий (`Visible.when(data.owner)` из `fe-app`). Субъекта нет — `throw` (дефект кода, как `streamCard`: `frontend/streams/logic/src/view-stream/stream-card.scode.ts:156`). Тип субъекта — `ProfileSubject = { readonly uuid: string }`.

**Р-3. Чтение человека — `getUser`, не `getUsersByIds`.** `getUser` объявляет `USER_NOT_FOUND` (отказ экрана штатным видом отказа канала, D-UI-20); `getUsersByIds` на пустом ответе заставил бы выдумывать ошибку. Цена — `visible: true` у `getUser` (один Def); допуск не меняется (`callers`, `allowAll`, `visible` логики не несёт). В данные идут только `uuid`, `name`, `nick`, `nameSource`, `createdAt`: **`telegramId` на экран не попадает** (spec «За рамками», долг Ф12) — один тест на ключи `data.person`. Переиграть: `getUsersByIds` и своя ошибка; отдача `telegramId` та же.

**Р-4. Чтения карточки и цена (C-DEBT-80; «не звать тяжёлое лишний раз»).**

| | Чтения карточки | Цена | Итог |
|---|---|---|---|
| **A (рекомендуется)** | `getUser`, один `getUserStudy`, `getUserReviewStats`, `listStreams({ mentorId: цель })`, `listCourses({ authorId })`, `listModules({ authorId, status: 'published' })`; независимые чтения параллельно (`Promise.all`) | на проде `getUserStudy` ~30–40 мс (104 записи); `listStreams` читает только потоки, `students.json` не разбирает | достижения: студент = `streams.length > 0` (из того же `getUserStudy`, три последних потока берутся из него же), ментор = `listStreams` не пуст (любой статус), автор = любой из двух списков не пуст |
| B | A, но ментор — `getUserMentoring` | на 5 000 записей 1,4–1,7 с против 0,49 с (`summary.md:81-90`), `visible: true` раньше Ф9 | отвергнуто: карточка открывается чаще окон, а число «вёл потоков» ей не нужно |

Карточка **не зовёт** `getUserMentoring`, `getUserStudy` — ровно один раз (тесты это закрепляют). Окна Ф9 читают своё при открытии, карточка им ничего не передаёт. Чтения «Отзывов» (`getUserReviewStats`), `listStreams`, `listCourses`, `listModules`, `getUserStudy` — декоративные: отказ скрывает свою строку или достижение, экран готов (как `listOwnStudents` у меню: `home-menu.scode.ts:55-67`); без `limit` (см. расхождение 7). Отказ `getUser` — отказ экрана. Переиграть: кэш или индекс в `StudentJsonRepo` по C-DEBT-80, триггер `students.json` > ~3 000 записей.

**Р-5. Достижения — открытый набор.** `ACHIEVEMENT_KINDS = ['student','mentor','author'] as const` в `platform/ui/src/profile/shared/achievement-data.ts` (Def `data.achievements` — массив `picklist` из него; порядок фиксирован). Определяет класс `ProfileAchievements` (код модуля: флаги источников → список видов в порядке набора). Слова — `Record<AchievementKind, string>` в представлении (новый вид без слова — ошибка `tsc`). В Ф8 на карточке только строка («🏅 Достижения: 🎓 студент · 🧑‍🏫 ментор · ✍️ автор»; нет данных — нет достижения, нет строки), без кнопок окон. Новое достижение (⚓ капитан) — значение в `ACHIEVEMENT_KINDS`, слово, источник в `ProfileAchievements`, действие и экран окна; карточка не перестраивается.

**Р-6. «Имя сохранено».** Действие `rename` (`uc: RenameUserUcDef`, `done: ProfileScreenDef.exits.renamed.with()`); `exits.renamed`: `label` «✅ Имя сохранено», `description` «Теперь другие видят тебя под этим именем.» (description показывается человеку — писать как реплику); исход сторис `renamed` с `after: ProfileScreenDef.at({})` (прецедент адреса в `after` — `enroll-in-stream.story.ts:34`). Результат: текст выхода, затем карточка с новым именем и без пометки. Пояс (`profileSettings`) подтверждения не имеет — экран перечитывается на месте и показывает новую зону. Переиграть: `done` → `ProfileScreenDef.at({})` без текста. Что нужно от пакета — «Внешние зависимости».

**Р-7. Форма имени.** `fields: [{ name: 'name', meaning: { hint: <просьба> } }]` из `RenameUserUcDef`: схема входа `UserName` сама даёт замечание у поля и сохраняет введённое (мастер `rejected` с `field: 'name'`); `catches` и `command` не нужны (`done` — только выход). Начальных значений и `editing` нет (поле нельзя предзаполнить временным «Без имени»). Текст просьбы — `hint` поля (шаг мастера его показывает): «Напиши своё настоящее имя — по нему ментор и одногруппники поймут, с кем учатся и общаются. Не подойдут «fxgpp» или «1_c00l». Уважай людей рядом и отвечай за свою учёбу.» Подпись «Имя» и пример «Марина Иванова» — из UC. Подсказка действия (`hint`): «Впиши имя, под которым тебя узнают ментор и одногруппники». Лог — без особенностей: имя открыто в oplog (D-124).

**Р-8. Часовой пояс.**
- **Список (Уральск — зона школы, `runners/assembly/src/school/school.ts:10`):** Asia/Oral «Уральск»; Asia/Aqtau «Актау»; Asia/Almaty «Астана, Алматы»; Europe/Moscow «Москва»; Asia/Yekaterinburg «Екатеринбург»; Asia/Tashkent «Ташкент»; Asia/Bishkek «Бишкек»; Europe/Kyiv «Киев»; Europe/Berlin «Берлин»; UTC «UTC».
- **Обоснование:** аудитория — Казахстан и соседи плюс эмигранты (Берлин, UTC — общий знаменатель). Все значения — канонические имена `TimeZoneVo` (проверил `Intl` в Bun: `Asia/Astana` отвергается, `Europe/Kyiv` канонично) — тест списка ловит опечатки. Вне списка человек зону не задаст; расширить — строка в `time-zone-data.ts`.
- **Форма:** действие `setZone` — `fields` с `schema: v.picklist(<значения>)` (+ `v.description`, UI-14), метки — код (`choices('setZone')` → `TimeZoneChoices.list()`; прецедент `picklist` + `choices` — `node_modules/dmg-ui/packages/example/src/frontend/todo/logic/finish-tasks/task-card.scode.ts:101`), подпись «Часовой пояс», подсказка «Выбери город — даты и время покажу по его времени».
- **Сброс:** отдельное действие `resetZone` («🏫 По зоне школы», тот же `SetTimeZoneUcDef` без поля, видно, только пока зона задана).
- **Показ:** «🕐 Часовой пояс: Уральск»; не задан — «🕐 Часовой пояс: не задан — время показываю по зоне школы»; зона не из списка — имя IANA как есть. Метки считает код (`data.zoneLabel`), вид слов не знает.
- Источник списка один: `platform/ui/src/profile/shared/time-zone-data.ts` (значения и метки), его читают Def (значения) и `TimeZoneChoices` (метки, `labelOf`).

**Р-9. Имя с пометкой — `PersonLabel` (`frontend/app/src/person-label.ts`).**
- **Данные:** фрагмент описания `PersonVo` = `{ uuid, name, nick?, nameSource? }` (`platform/ui/src/profile/shared/person-data.ts`, экспорт из `@u7-scl/ui`; образец — `ReviewCard`: `peer-review/shared/review-card.ts`, `school-reviews.screen.ts`). Экраны Ф11 кладут его в свои `data` как есть.
- **Показ:** `PersonLabel.of(person)` — `nameSource !== 'default'` → имя как есть; иначе «{name} (имя ещё не указано) · @{nick}»; без ника — «· №{код}». Код — последние 4 знака `uuid` без дефисов (в UUIDv4 и v7 они случайны, первые у v7 — время). Слова «(имя ещё не указано)» — слова чата, исключение `fe-app` рядом с `RowLabel`/`StudyStatusLines`/`ProgressBar` (D-OS-8); записывается в `frontend.md`.
- **Имя берётся из `person.name`,** а не из константы (в `data` значение — `USER_NAME_DEFAULT`; в примерах и тестах — константа, не литерал).

**Р-10. Кирпич связи — `ContactLinks` (`frontend/profile/chat/src/shared/contact-links.ts`, наружу через `public.ts`, UI-32).**
- **API:** `ContactLinks.of(person: PersonVo, communityUrl: string)`, методы `appendNick(text)` (строка «💬 Ник: @nick», ник — фрагмент-ссылка `TextBuilder.link`), `appendHint(text)` (подсказка без ника), `links(kit)` (кнопки-ссылки `kit.link`).
- **Подписи кнопок (критерий 5а):** «✉️ Написать» (ссылка `https://t.me/<ник>`, только при нике) и «👥 Группа сообщества» (ссылка на `communityUrl`, только без ника). «✉️ Написать через бота» — Ф10, отдельное действие экрана, не часть кирпича; подписи близки — смотреть на ручной проверке, переименование — константа `ContactTexts` в одном месте.
- **Подсказка без ника (ФР-12):** «Ника в Telegram нет, напрямую не написать. Можно связаться в группе сообщества школы (кнопка ниже) или, если вы учитесь в одном потоке, — в группе потока.» (группа потока — без ссылки).
- **Режим владельца:** у своей карточки показывается только строка ника (читатель смотрит «как другие»); подсказка и кнопки — когда читатель не тот человек (решает вид по `data.owner`).
- **Безопасность адреса** (`channel-package-view.md`, «Кнопка-ссылка»): ник приходит из Telegram, поэтому кирпич строит адрес сам на фиксированном хосте `t.me` и принимает ник только вида `^[A-Za-z0-9_]+$`; иное — как «ника нет» (без ссылки, без «✉️ Написать»). Проверка — в кирпиче, одна.
- **Откуда `communityUrl`:** данные приложения — аргумент реестра кода (`ProfileCodes.of({ communityUrl })`, как `streamsCodes({ communityUrl })`, `open-school-bot-codes.ts:38`) → поле `data.communityUrl`; вид читает его из данных. Переиграть: отдельный экран группы сообщества не нужен.

**Р-11. Главное меню.** Новое действие `profile` («👤 Профиль», переход на `ProfileScreenDef.at({})`, всем, после «Менторинга», перед «❓ Помощь»); `OpenMenuStoryDef.leads` + `ViewProfileStoryDef`. Данные меню: `nameMissing: boolean` (`subject.view().nameSource === 'default'`), у временного имени `name` пусто (приветствие «👋 Привет!»). Строка под «что здесь»: «Имя не указано — открой «👤 Профиль» и впиши своё.» (ФР-2 + точка, как у соседней строки). Ряды кнопок («по два», `ux`) в Ф8 не делаем: снимок их не различает, прежние двери в один столбец. Пример `anonymous` (`home-menu.screen.ts:92-93`) переименовать в «Субъекта нет»: `label: 'Без имени'` теперь путают с константой; новые примеры — `nameMissing` (`name` пусто, `nameMissing: true`).

**Р-12. Слова исхода.** `StudyOutcomeText` (chat профиля, `shared/study-outcome-text.ts`): зачислен → «зачислен», учится → «учится», пройден → «пройден», пройден, но не освоен → «пройден, но не освоен», не пройден → «не пройден», ушёл + причина → «ушёл сам» / «снят ментором» / «снят за бездействие», ушёл без причины → «ушёл». Ф9 использует его же. Данные строки (`study-data.ts`): `status` и `cause` — `picklist` из значений домена со связкой `as const satisfies readonly StudyOutcome['status'][]` (тип в контракте `stream/contract.ts:122`). **Дубль вне границ:** те же слова в `frontend/streams/chat/src/choose-next/outcome-words.ts:7-11` и `frontend/app/src/study-status-lines.ts:17-19` — сводить после Ф9 (кандидат в долг, не в этом срезе).

**Р-13. Строки карточки** (тексты по `docs/ux.md` § 9, «ты»; пустые строки скрыты):
1. `👤 {PersonLabel}` — жирным;
2. владельцу — `ℹ️ Так твой профиль видят другие.`;
3. `💬 Ник: @nick` (ссылка);
4. `📅 В школе с: {дата по зоне места}` (`LocalZone.of(context.timeZone).formatDate`, D-90);
5. `🏅 Достижения: …`;
6. `📚 Потоки:` и до трёх строк `• «{название}» — {исход}` (поток не найден — «• поток не найден — {исход}»), затем «… и ещё N» (порядок — как отдал `getUserStudy`: живые первыми, затем свежие);
7. `📥 Отзывов получено: N` (показываем и при 0, пока чтение удалось: факт, не скрытие);
8. не владельцу — `ContactLinks.appendHint` (если ника нет).
Кнопки — владельцу «✏️ Имя», «⚙️ Настройки»; ссылки — `links(kit)` последним аргументом `kit.message`.

**Р-14. Входа `/profile` и `?start=profile` в Ф8 нет.** Критерий 5 — «из главного меню»; вход приложения — `entries` + точки Telegram (CH-02) правка оболочки вне брифа. Адрес профиля `/link` работает и так.

**Р-15. Один e2e в Ф8** (проводка, вместо одноимённого пункта Ф12): «свой профиль из меню → «✏️ Имя» → непригодное/пригодное имя → «Имя сохранено» и карточка; «⚙️ Настройки» → «🕐 Часовой пояс» → выбор → экран с зоной». Проверяет `visible`, подключение сторис, кода и представлений на боевой сборке (CH-01 и `arch:check` этого не покажут). Ф12 свой пункт «свой профиль и имя» сокращает на это.

**Р-16. Генератор** (команды — точные):
```
bun run gen ui-module profile runners/u7-bot --write
bun run gen story profile view-profile profile --write
bun run gen story profile edit-profile profile-settings --write
bun install
```
Затем руками: `profile-codes.ts` переписывается в класс `ProfileCodes.of(facts)` (`process/naming.md`, «Фронт»); `exports` `"./public"`; подключения в оболочке и наборе (генератор их печатает); заглушки `TODO` и `load` — `arch:check` красный (UI-13), пока не заполнены.

## Шаги

1. **`dmg-test-designer` (Sonnet, high) — Red.** Запустить команды Р-16 (каркас с заглушками; красные тесты падают на `TODO` и на отсутствующих классах), написать тесты и тестовые данные по таблице «Сценарии тестов и владельцы», перечисленные снимки и правки существующих тестов («Судьба существующих тестов»). Подтвердить красный прогон по каждому новому файлу. Коды `Р-N` в коде и тестах не писать.
2. **`dmg-ui-author` (Opus) — Green.** Заполнить Def, коды, представления, `PersonLabel`; `visible: true` в пяти Def; подключения (набор, оболочка); `bun install`; тексты — как в брифе. `bun run check`, `bun run arch:check`, `bun run graph && bunx dmg-core docs gen`; числа узлов и рёбер до/после — в отчёт.
3. **`dmg-reviewer` (Opus, high).** Сверка по рёбрам графа среза («Читаемость графа»), чеклист `frontend-tasks-status.md` § 5, ux § 9 (строки владельца и других одинаковы), приватность (нет `telegramId`), UI-32 (`public.ts`), удаления тестов — по таблице.

## Было → станет

### Описание (`platform/ui`)

| Было | Станет |
|---|---|
| Модулей 8 (`open-school-ui.set.ts`) | + `ProfileUiModuleDef` (`name: 'profile'`, `screens: [ProfileScreenDef, ProfileSettingsScreenDef]`, `stories: [ViewProfileStoryDef, EditProfileStoryDef]`, уведомлений нет) |
| — | `ProfileScreenDef` (`profile`, «👤 Профиль»): `params { userId? }`; `reads [GetUserUcDef, GetUserStudyUcDef, GetUserReviewStatsUcDef, ListStreamsUcDef, ListCoursesUcDef, ListModulesUcDef]`; `data { person: PersonVo, createdAt, owner, studies { rows[≤3] { title?, status, cause? }, more }, achievements: AchievementKind[], reviewsReceived?: int, communityUrl }`; `actions { rename (uc, fields name, done → exit renamed), settings (to ProfileSettingsScreenDef) }`; `exits { renamed }`; примеры `own`, `ownTemporary`, `other`, `otherNoNick`, `newcomer`, `manyStreams` |
| — | `ProfileSettingsScreenDef` (`profileSettings`, «⚙️ Настройки»): `params {}`; `reads [GetUserUcDef]`; `data { timeZone?, zoneLabel? }`; `actions { setZone (uc SetTimeZoneUcDef, fields timeZone — picklist), resetZone (uc SetTimeZoneUcDef) }`; примеры `unset`, `set` |
| — | `ViewProfileStoryDef` (`viewProfile`): старт `profile`, `screens [profile]`, `outcomes { renamed: { exits: [ProfileScreenDef.exits.renamed], after: ProfileScreenDef.at({}) } }`, `leads [EditProfileStoryDef]`; `EditProfileStoryDef` (`editProfile`): старт `profileSettings`, исходов нет |
| — | `shared/`: `PersonVo`, `StudyRowVo`/статусы, `ACHIEVEMENT_KINDS`, `TIME_ZONE_DATA` — экспорт из `index.ts` для `fe-app` и канала |
| `HomeMenuScreenDef`: `data { name, hasStudy }`, действия `school courses study mentoring` (`home-menu.screen.ts:23-60`) | `data { name, hasStudy, nameMissing }`; + действие `profile` → `ProfileScreenDef`; примеры `guest/student/helpOpen/anonymous` дополняются `nameMissing: false`, + пример `nameMissing`; `anonymous.label` → «Субъекта нет» |
| `OpenMenuStoryDef.leads`: школа, курсы, учёба, потоки ментора (`open-menu.story.ts:28-33`) | + `ViewProfileStoryDef` |

### Код модуля (`frontend/profile/logic`, `frontend/home/logic`)

| Было | Станет |
|---|---|
| — | `ProfileCodes.of({ communityUrl })` (`CodeLoaders.of(ProfileUiModuleDef, …)`, лениво, UI-06); `ProfileFacts`, `ProfileSubject` — `*.types.ts` |
| — | `ProfileScreenCode extends ScreenCode<Profile, ProfileSubject>`: `load` (Р-2, Р-4: параллельные декоративные чтения, три потока из `getUserStudy`, «ещё» = остаток, `reviewsReceived` из `received`), `availability { rename, settings }` через `Visible.when(data.owner)`, `actions.rename.done` → `exits.renamed.with()`, `actions.settings.done` → `ProfileSettingsScreenDef.at({})` |
| — | `ProfileAchievements.of(sources)` → `AchievementKind[]` в порядке `ACHIEVEMENT_KINDS`; `TimeZoneChoices` (`list()`, `labelOf(zone)`) |
| — | `ProfileSettingsScreenCode`: `load` (`getUser` по `subject.uuid`; `zoneLabel` через `TimeZoneChoices`), `choices('setZone')`, `availability.resetZone` (`Visible.when(timeZone !== undefined)`), `done` обоих действий — свой адрес |
| `HomeMenuScreenCode.load`: `name = view().name` (`home-menu.scode.ts:63`); `actions` 4 двери (`:37-42`) | `nameMissing` и `name` по Р-11; + `profile: { done: () => ProfileScreenDef.at({}) }`, без записи в `availability` (всем); `HomeTestSet` + `ProfileUiModuleDef` и `foreign(ProfileUiModuleDef)` (`home-test-set.test-kit.ts:23-33,38-46`); `personOf.view` отдаёт `nameSource` (`home-world.test-kit.ts:30`) |

### Канал (`frontend/profile/chat`, `frontend/home/chat`, `frontend/app`)

| Было | Станет |
|---|---|
| — | `ProfileView` (`ScreenPresenter.of(ProfileScreenDef, …)`): строки Р-13, `ContactLinks`, `LocalZone`, `StudyOutcomeText`, `PersonLabel`; данных нет — `kit.message(label)` |
| — | `ProfileSettingsView`: «⚙️ Настройки» и строка зоны (Р-8) |
| — | `ContactLinks`, `StudyOutcomeText`; `public.ts` экспортирует только `ContactLinks` (не виды, UI-32); `profileChatViews` с двумя видами |
| `HomeMenuView` приветствие и справка (`home-menu.view.ts:24-39`) | + абзац `nameMissing` после «что здесь» (до справки) |
| `fe-app`: 13 классов (`frontend/app/src/index.ts`) | + `PersonLabel` |

### Оболочка и домен

| Было | Станет |
|---|---|
| `OpenSchoolBotUiAppDef.stories`: 26 сторис (`open-school-bot.ui-app.ts:76-103`) | + `ViewProfileStoryDef`, `EditProfileStoryDef`; `entries` без изменений (Р-14) |
| `OpenSchoolBotCodes.modules`: 8 реестров (`open-school-bot-codes.ts:34-43`); `OpenSchoolBotViews`: 8 (оба метода) | + `ProfileCodes.of({ communityUrl: facts.communityGroup.url })`; + `profileChatViews` (в `of` и `ofSet`) |
| `visible` не стоит у `getUser`, `renameUser`, `setTimeZone`, `getUserStudy`, `getUserReviewStats` | `visible: true`; остальные новые UC (`getUserMentoring`, `listReviewsAbout`, `sendMessage`, `getMessage`, `syncNick`, `setDirectChannel`) — без изменений |

### Расширяемость для Ф9–Ф11 (что достраивают, не переписывая)

| Фаза | Что добавляется | Куда | Что не меняется |
|---|---|---|---|
| Ф9 | действия окон и «📥 Отзывы мне/Отзывы» (`availability` по `data.achievements` и `reviewsReceived`); экраны окон и `reviewsAbout`; `visible` у `getUserMentoring`, `listReviewsAbout`, `listMyReviews`; значение в `ACHIEVEMENT_KINDS` для капитана | `profile.screen.ts`, `profile.scode.ts`, новые сторис и экраны модуля | набор данных карточки, `PersonVo`, строки, `ContactLinks` |
| Ф10 | необязательное поле `directChannel` в `PersonVo`; действие «✉️ Написать через бота» (`to` на старт сторис `messages` UI, `availability` по `directChannel`, отключено с причиной) | `person-data.ts`, `profile.screen.ts`; кирпич не меняется | `ContactLinks` (только t.me) |
| Ф11 | `person: PersonVo` и `communityUrl` в `data` пяти экранов; `ContactLinks` из `@u7-scl/fe-profile-chat/public`, `PersonLabel` из `fe-app`; действия «👤 Профиль» (`ProfileScreenDef.at({ userId })`) и `leads` на `ViewProfileStoryDef`; `communityUrl` в `mentoringCodes`/`coursesCodes`; `ProfileUiModuleDef` в их тестовые наборы | модули потоков, ментора, курсов | описание и код профиля |

## Сценарии тестов и владельцы

| Поведение | Владелец | Файл | Сценарии |
|---|---|---|---|
| Имя с пометкой | `PersonLabel` | `frontend/app/src/person-label.test.ts` | пригодное (`nameSource` нет и `'given'`) — как есть; временное с ником — «… (имя ещё не указано) · @nick»; без ника — «· №» + последние 4 знака `uuid` |
| Ссылка на ник, «Написать», подсказка | `ContactLinks` | `frontend/profile/chat/src/shared/contact-links.test.ts` | ник → строка-ссылка `https://t.me/<ник>` и кнопка «✉️ Написать»; без ника — нет ни строки, ни кнопки, есть подсказка и «👥 Группа сообщества» с `communityUrl`; ник с недопустимыми знаками — как без ника, адрес не строится |
| Слова исхода | `StudyOutcomeText` | `…/shared/study-outcome-text.test.ts` | одна таблица `test.each`: девять сочетаний статус+причина из Р-12 |
| Список зон | `TimeZoneChoices` | `frontend/profile/logic/src/time-zone-choices.test.ts` | каждое значение списка — канонический выход `v.parse(TimeZoneVo, значение)`; `labelOf` известной → метка, неизвестной → имя как есть |
| Набор достижений | `ProfileAchievements` | `…/view-profile/profile-achievements.test.ts` | таблица источников: ничего; только студент/ментор/автор; все три — порядок `student, mentor, author`; автор по курсам или по модулям |
| Чужой, свой, свой по `userId` | `ProfileScreenCode` | `…/view-profile/profile.scode.test.ts` | без `userId` читается `subject.uuid`, `owner: true`; `userId` = свой — то же; чужой — `owner: false`, `getUser` по чужому id |
| Кнопки владельца и чужого | то же | то же | владелец — `rename`, `settings`; чужой — ни одного действия |
| Строки одинаковы | то же + `ProfileView` | то же + `profile.view.test.ts` | код: данные для владельца и чужого равны по всем полям, кроме `owner`; вид: одинаковые данные с `owner: true/false` дают одинаковый текст, кроме строки «Так твой профиль видят другие.» |
| Данные: потоки, отзывы, дата | `ProfileScreenCode` | `profile.scode.test.ts` | 0, 3 и 4 потока (три строки и `more`: 0/0/1), порядок как у UC; `reviewsReceived` из `getUserReviewStats`; `createdAt` из записи |
| Цена чтений | то же | то же | `getUserStudy` ровно один раз; `getUserMentoring` не зовётся; `listStreams` — с `mentorId` цели, `listCourses` — с `authorId`, `listModules` — с `authorId` и `status: 'published'` и без `limit` |
| Отказы чтений | то же | то же | отказ любого из пяти декоративных чтений — экран `ready`, строка/достижение скрыты, `faults` пуст; `USER_NOT_FOUND` у `getUser` — отказ экрана |
| Приватность | то же | то же | ключи `data.person` — только `uuid, name, nick, nameSource` (нет `telegramId`) |
| Форма имени | то же | то же | непригодное (`.`) — `rejected` с замечанием у поля `name`, UC не вызван; пригодное — выход `renamed`, UC вызван с `{ name }` |
| Настройки | `ProfileSettingsScreenCode` | `…/edit-profile/profile-settings.scode.test.ts` | зона из списка → `timeZone` и метка; не задана → полей нет; вне списка → метка = имя; `resetZone` скрыта без зоны; `setZone` вызывает UC с `{ timeZone }`, `resetZone` — с `{}`; `choices('setZone')` — список `TimeZoneChoices` |
| Тексты карточки | оболочка: снимки `ExamplePreview` | `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` | + `[ProfileScreenDef, own|ownTemporary|other|otherNoNick|newcomer|manyStreams]`, `[ProfileSettingsScreenDef, unset|set]`; точечно — ник как фрагмент-ссылка (снимок его не различает) |
| Пустые строки скрыты, владелец без кнопок связи | `ProfileView` | `profile.view.test.ts` | `newcomer` — нет «Достижения», «Потоки»; владелец — ни одной ссылки; чужой с ником — «✉️ Написать» (проводка к `ContactLinks`) |
| Меню: дверь | `HomeMenuScreenCode` | `home-menu.scode.test.ts` | `profile` у всех составов, порядок после `mentoring`; переход на `profile` |
| Меню: временное имя | `HomeMenuScreenCode`, `HomeMenuView` | `home-menu.scode.test.ts`, `home-menu.view.test.ts` | `nameSource: 'default'` — `name: ''`, `nameMissing: true`; вид — строка «Имя не указано …» после «что здесь»; при имени её нет |
| Меню: тексты | снимки | `open-school-bot-home.test.ts` | + снимок примера `nameMissing`; прежние обновлены (кнопка «👤 Профиль») |
| Сборка: лимиты примеров | `ExampleLimits` | `open-school-bot-views.test.ts` | без правок; `ProfileCodes.of` в `OpenSchoolBotCodes` — исполняет |
| Проводка на боевой сборке | e2e | `runners/u7-bot/tests/e2e/profile.e2e.test.ts` | Р-15 |

## Судьба существующих тестов

| Файл (прогонов) | Решение | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `frontend/home/logic/src/open-menu/home-menu.scode.test.ts` (≈14) | оставить, дополнить | `test.each` «состав дверей по человеку» + `profile` (всем, в конце перед справкой); `test.each` «переход» + `profile`; «данные» — `exampleData` с `nameMissing`; + тест временного имени; тест «человека нет» ссылается на пример `anonymous` (переименован) |
| `frontend/home/chat/src/open-menu/home-menu.view.test.ts` (6) | оставить, дополнить | тип данных в `textOf` +`nameMissing: false`; + два теста строки «Имя не указано …» |
| `home-world.test-kit.ts`, `home-test-set.test-kit.ts` | правка | `nameSource` у субъекта; `ProfileUiModuleDef` в наборе и как «чужой» модуль |
| `runners/u7-bot/src/ui/open-school-bot-home.test.ts` (≈10) | переписать список | в `test.each` оставить «студент» и «ментор школы» (боевой `UserAr`, настоящий путь прав), строку «админ» удалить — ветка `isAdmin` покрыта в `home-menu.scode.test.ts` (состав дверей «админ») и в домене; строку сбоя порта (`:185`) обновить (+«👤 Профиль»); снимки — обновить |
| `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` + `.snap` | дополнить | прежние кейсы не меняются (снимки меню в нём нет, `homeMenu` не перечислен); + кейсы профиля |
| `runners/u7-bot/tests/e2e/stale-buttons.e2e.test.ts` (`GUEST_MENU`, `STUDENT_MENU`, `:33-34`) | правка констант | + «👤 Профиль» перед «❓ Помощь» |
| `runners/u7-bot/tests/e2e/entry.e2e.test.ts` (`:97`) | без правок | приветствие по имени «Анна» — прежнее поведение |
| `open-school-bot-story.test.ts`, `open-school-bot-views.test.ts`, остальные e2e | без правок | `MENU_GREETING` «Привет, Тест!» не меняется; лимиты проверяют новые примеры сами |
| тесты состава модулей/UC/приложения | не пишем | grep `*.test.ts` на `OpenSchoolUiSetDef.modules`, перечисления дверей меню вне перечисленного — нет; `docs.generated` есть, состав держат `docs/state` и `arch:check` |

**Оценка (сигнал):** новых тестов ≈ 50 деклараций (≈ 75 прогонов: `PersonLabel` 3, `ContactLinks` 6, слова исхода 9, зоны 3, достижения ≈ 8, `profile.scode` ≈ 20, настройки ≈ 8, `ProfileView` 4, меню +5, снимки +9, e2e 1); удалено ≈ 1 строка таблицы (`админ`). Рост без аналога в старом коде — новое поведение.

## Сохраняемое поведение

- Двери меню и порядок: «🏫 Школа», «📖 Курсы», «🎓 Моя учёба» (при записях), «🛠️ Менторинг» (ментор школы или админ), затем «👤 Профиль» (новая), «❓ Помощь» (локальное, всегда).
- Приветствие по имени, «👋 Привет!» без имени, строка «что здесь» и блок справки не меняются; отказ `listOwnStudents` скрывает только «Моя учёба».
- Без субъекта меню — состав гостя, имя пусто, броска нет.
- «Назад» — автокнопка беседы; `/start` и `/link` без правок; адрес профиля `ProfileScreenDef.at({ userId })` открывается ссылкой.
- Время всех экранов — в зоне человека, иначе в зоне школы (Ф5, порт `PersonPlaces`); в Ф8 экраны его не вычисляют.
- Запись `user` и домен: меняется только `visible`; прежние тесты домена и бэкенда не затрагиваются.

## Внешние зависимости

- **Def чужих модулей (читаются, без правок, кроме `visible`):** `user` (`getUser`, `renameUser`, `setTimeZone`), `stream` (`getUserStudy`, `listStreams`), `peer-review` (`getUserReviewStats`), `course` (`listCourses`, `listModules`).
- **Inbound:** вызывающих из других UI-модулей нет (Ф11); `home` → `profile` — единственная связь, оба в одном наборе, `dependsOn` не нужны (UI-связи — в `leads`).
- **Данные сборки:** `communityUrl` от `school.communityGroup.url` (`SchoolFacts`), через `OpenSchoolBotCodes`.
- **Платформа (`dmg-ui` 0.25.0, не править):** потребностей, блокирующих срез, нет. Кандидаты для записи в долг проекта или `discussion.md` пакета (решает orchestrator, `process/numbering.md`): (1) штатное подтверждение успеха действия экрана без выхода (сейчас — текст выхода, Р-6); (2) расширение `fields`, чтобы список из `choices` задавался без дублирования значений в Def.
- **Долг:** узкий вид пользователя без `telegramId` (spec «За рамками») — Ф12; слова исхода в трёх модулях — после Ф9.

## Читаемость графа

1. **Входы.** `homeMenu` → действие `profile` → `profile` (старт `viewProfile`); `openMenu` → `leads` → `viewProfile`; `profile` → действие `settings` → `profileSettings` (старт `editProfile`); `viewProfile` → `leads` → `editProfile`. Внешних адресов (`entries`) и ссылок уведомлений в Ф8 нет. Ф11 добавит входы из `streams`, `mentoring`, `courses` (`leads` на `viewProfile`).
2. **Общий экран.** `profile` — старт одной сторис; свой/чужой — не два экрана, а параметр `userId` (виден в графе как `params`). Чужие модули ведут только на `start` (UI-36): `ProfileScreenDef.at({ userId })`.
3. **Чего граф не покажет** — отдельным пунктом и способом узнать:
   - кто владелец и какие кнопки видны (`data.owner` в коде) — `description` экрана, пример `own`/`other`, `profile.scode.test.ts`;
   - какие чтения декоративны (отказ скрывает строку) — `description`, тесты «отказы чтений»;
   - что `getUserMentoring` карточка не зовёт (Р-4) — тест «цена чтений»;
   - самоадрес в `after` исхода `renamed` — `description` исхода;
   - построение ссылки на ник (`t.me`, проверка ника) — `contact-links.test.ts`;
   - правка оболочки — `/link` на профиль с `userId` (вход через канал, не через граф).
4. **UI-37 (Ф11).** В Ф8 `profile` — «раздел» (в `viewProfile` ведёт только корневая `openMenu`). В Ф11 в `viewProfile` поведут сторис трёх модулей — модуль станет вспомогательным, нужно ≥ 2 модулей-источников; подключать их все (`streams`, `mentoring`, `courses`), не по одному.
5. **Числа:** до — 656 узлов, 1140 рёбер; ожидаемый рост — модуль, 2 сторис, 2 экрана, 5 действий (включая `home → profile`), 1 выход, 1 исход, чтения 6+1 и т. п.; автор приносит числа после `bun run graph`, объясняет расхождение с ожиданием.

## Открытые вопросы

Нет. Решения по тексту, составу списка зон, способу показать «Имя сохранено», формам связи и цене чтений — тактика (Р-4, Р-6, Р-8, Р-10), переигрываются дёшево. Для сведения Нурболату (в ручной проверке Ф8): подписи «✉️ Написать» и (Ф10) «✉️ Написать через бота» похожи — править одной константой.

## Правила (ID `rules.md`)

- `dmg-ui`: UI-01, UI-05, UI-06, UI-07, UI-08, UI-09, UI-11, UI-12, UI-13, UI-14, UI-15 (`catches` нет), UI-17, UI-19, UI-20 (примеры по схемам), UI-21, UI-23, UI-24, UI-25, UI-27, UI-28…UI-34 (слои; UI-32 — только `public.ts`), UI-35, UI-36, UI-37 (граница Ф11), CH-01, NM-01 (`scripts/ui-file-names.test.ts`).
- `dmg-core`/проект: ARC-04, ARC-09, ARC-12, ARC-14, ARC-15, CODE-01, CODE-02, CODE-04, TST-01, TST-04, TST-05, TST-06, TST-08, TST-09, DOC-11; D-OS-7, D-OS-8, D-OS-10 (факты и открыто), D-OS-14, D-UI-120 (публичный вход), D-UI-142 (ссылки), D-90 (`LocalZone`), D-80 (примеры), D-124 (имя и ник открыты в oplog).

## Документы

Срез `dmg-core` не правит; `bun run docs:impact` в этом репо не нужен.
- `docs/architecture/frontend.md:10` и `docs/architecture/ui-module.md:61` — + `PersonLabel` в списке `fe-app`, исключение «слова чата» (рядом с `RowLabel`/`StudyStatusLines`/`ProgressBar`).
- `docs/state` — `bun run graph && bunx dmg-core docs gen` (новые страницы модуля `profile`, правки меню, `visible` у пяти UC).
- Ф12 (`documentarian`): `platform/ui/docs/profile.md` + строка в `platform/ui/docs/index.md`, `docs/ux.md` § 9 (временное имя, «Имя сохранено» через выход), `docs/product/product.md`; кандидаты в долг — «подтверждение успеха действия экрана» и «слова исхода в трёх местах».

## Критерии приёмки

Поведение проверяется на одном уровне; сборка и e2e — только проводка.

1. **Правило имени (критерий 1 spec)** не повторяется в Ф8: `grep -rn "user-name\|UserName" frontend/profile frontend/app --include=*.test.ts` — только `PersonLabel`/форма имени как потребители; тест формы — `rejected`+`field: 'name'`, UC не зван.
2. **Имя (критерий 2).** `profile.scode.test.ts`: непригодное — `rejected` у поля, пригодное — выход `renamed`; `PersonLabel`: временное с пометкой, не временное — без неё; e2e (Р-15): «Имя сохранено» и карточка без пометки.
3. **Пояс (критерий 4).** `profile-settings.scode.test.ts`: задание и сброс; `time-zone-choices.test.ts`: список каноничен; e2e: выбор зоны и экран с ней. Зона на экранах — Ф5.
4. **Свой профиль из меню (критерий 5).** `home-menu.scode.test.ts` (дверь у всех, переход), `open-school-bot-home.test.ts` (снимки), e2e (дверь → карточка).
5. **Ник и «Написать» (критерий 5а).** `contact-links.test.ts`: ник — ссылка, «✉️ Написать» — по нику, без ника — подсказка и «👥 Группа сообщества»; `profile.view.test.ts` — проводка.
6. **Строки одинаковы** — `profile.view.test.ts` и `profile.scode.test.ts` (данные владельца и чужого равны, кроме `owner`).
7. **Цена карточки.** Один `getUserStudy`, ни одного `getUserMentoring` (тест); `grep -rniE "getUserMentoring" frontend/profile platform/ui/src/profile` пуст; `grep -rn "telegramId" frontend/profile platform/ui/src/profile frontend/app` пуст.
8. **Код и тесты чисты.** `grep -rnE "Р-[0-9]+|Q-[0-9]+|брифа" frontend/profile frontend/app platform/ui/src/profile` пуст; `grep -rn "'Без имени'" platform/ui/src/profile frontend/profile frontend/app` пуст (значение — `USER_NAME_DEFAULT`); `PersonLabel` нигде не копируется.
9. **Границы.** `git diff --stat` не содержит `backend/`, прочих `frontend/*` модулей, `data/`; в `platform/domain` — только пять строк `visible: true`.
10. **Граф и состав.** `bun run arch:check` зелёный (UI-07 достижимость, UI-11 у пяти UC есть вызывающий, UI-24, UI-32); `bun run graph` — числа до/после в отчёте; `bunx dmg-core docs gen` — `docs/state` без расхождений; `scripts/ui-file-names.test.ts` зелёный.
11. **`bun run check` зелёный;** число тестов — сигнал (оценка выше; удалено ≈ 1 прогон «админ»).

## Риски

- **`fields` + `picklist` + `choices` на одном поле** (Р-8) — комбинация подтверждена учебным образцом, но не проверена на этом проекте: сначала красный тест, при несовпадении — эскалация (не обход).
- **Самоадрес в `after`.** Выход `renamed` ведёт на тот же экран; если беседа при этом дублирует путь «Назад» — проверить на e2e и вручную; запасной путь — `done: ProfileScreenDef.at({})` без текста.
- **Декоративные чтения скрывают сбой тихо:** человек видит карточку без потоков вместо отказа. Принято; лог отказов и `faults` — по общему правилу канала.
- **Тяжёлое чтение при росте** — C-DEBT-80, триггер в долге; карточка один `getUserStudy`.
- **`communityUrl` обязателен** в `ProfileCodes.of`; Ф11 протащит его в `mentoringCodes`/`coursesCodes` (у `streamsCodes` уже есть).
- **Параллельный трек `test-audit-u7`** `frontend/` и `runners/u7-bot/src/ui` переписывает частично (его Ф2/ФР-2): перед Ф8 — `git log main`, `herald inbox`; `docs/state` при конфликте перегенерировать.
- **Подписи «✉️ Написать» и «✉️ Написать через бота»** близки (Ф10) — проверка на ручной панели.
