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

## Отчёты

### Red — dmg-test-designer (Sonnet, high)

Статус: готово. Красный прогон подтверждён по каждому новому и изменённому файлу. Эскалаций нет.

#### Что сделано

**Каркас.** Выполнены четыре команды из брифа: `ui-module profile runners/u7-bot`, две `story …` и `bun install`. Генератор изменил `platform/ui/src/index.ts`, `runners/u7-bot/package.json` и `bun.lock`. Подключения («Подключи …») и заполнение заглушек не делал. Подключения в набор и оболочку для импорта тестов не понадобились: `ProfileUiModuleDef`, `ProfileScreenDef` и другие Def уже экспортируются из `@u7-scl/ui`, а реестр `ProfileCodes` красный по отсутствию экспорта.

**Новые файлы** (число тестов — по прогону на моём временном прототипе, см. ниже):

| Файл | Сценарии | Тестов |
|---|---|---|
| `frontend/app/src/person-label.test.ts` | пригодное имя (источника нет, `'given'`) как есть; временное с ником; временное без ника — «· №» и последние 4 знака `uuid` | 4 |
| `frontend/profile/chat/src/shared/contact-links.test.ts` | ник: строка-ссылка `t.me` и кнопка «✉️ Написать»; без ника: подсказка и «👥 Группа сообщества»; ник с недопустимыми знаками (пробел, путь, кириллица, вторая строка) трактуется как отсутствие ника | 8 |
| `frontend/profile/chat/src/shared/study-outcome-text.test.ts` | одна таблица из девяти сочетаний статус+причина | 9 |
| `frontend/profile/logic/src/time-zone-choices.test.ts` | значения списка канонические (`v.parse(TimeZoneVo, …)`); `labelOf` известной зоны; `labelOf` неизвестной | 3 |
| `frontend/profile/logic/src/view-profile/profile-achievements.test.ts` | ничего; студент; ментор; автор по курсам; автор по модулям; курсы и модули вместе; порядок набора; все три | 8 |
| `frontend/profile/logic/src/view-profile/profile.scode.test.ts` | чья карточка (3 строки), действия владельца и чужого, строки одинаковы кроме `owner`; потоки 0/3/4; отзывы, дата, группа; достижения; приватность; цена чтений; пять отказов декоративных чтений; `USER_NOT_FOUND`; форма имени (2); переход в настройки | 21 |
| `frontend/profile/logic/src/edit-profile/profile-settings.scode.test.ts` | зона из списка; не задана; вне списка; доступность `resetZone` (2); `choices`; `setZone`; `resetZone` | 8 |
| `frontend/profile/chat/src/view-profile/profile.view.test.ts` | строки владельца и чужого; скрытие пустых строк; «Отзывов получено: 0»; владельцу без ссылок (с ником и без); чужому с ником; чужому без ника | 7 |
| `frontend/profile/logic/src/profile-world.test-kit.ts` | мир тестов: `ProfileWorld`, `personOf`, `studyRow`, `subjectContext`, `refuse`, `movedTo`, тип `ProfileData = DataOf<typeof ProfileScreenDef>` | — |
| `frontend/profile/logic/src/profile-test-set.test-kit.ts` | набор из одного модуля `profile`, `COMMUNITY_URL` | — |
| `runners/u7-bot/tests/e2e/profile.e2e.test.ts` | (1) меню → «👤 Профиль» → «✏️ Имя» → «.» не принято → «Марина Иванова» → «✅ Имя сохранено» и карточка без пометки; (2) «⚙️ Настройки» → «🕐 Часовой пояс» → «Берлин» → строка «🕐 Часовой пояс: Берлин» и запись `Europe/Berlin` | 2 |

**Изменённые файлы:**
- `frontend/home/logic/src/open-menu/home-menu.scode.test.ts` (18 тестов): двери + `profile` во всех составах; переход на `profile`; таблица `nameMissing` (источника нет / `'given'` / `'default'`, у временного имя пустое).
- `frontend/home/chat/src/open-menu/home-menu.view.test.ts` (7): `nameMissing` в типе данных; два теста строки «Имя не указано — открой «👤 Профиль» и впиши своё.» (показ и порядок до справки). Строку я поставил отдельным абзацем (`\n\n`), потому что в брифе она названа «абзац»; в Р-11 написано «строка под …».
- `frontend/home/logic/src/home-world.test-kit.ts`: `nameSource` у субъекта.
- `frontend/home/logic/src/home-test-set.test-kit.ts`: `ProfileUiModuleDef` в наборе и как «чужой» модуль.
- `runners/u7-bot/src/ui/open-school-bot-home.test.ts` (12): убрана строка «админ»; кнопки со «👤 Профиль»; тест «без имени» переименован в «субъекта нет»; добавлен кейс `nameMissing`.
- `runners/u7-bot/src/ui/__snapshots__/open-school-bot-home.test.ts.snap`: шесть существующих снимков правлены вручную (кнопка `[👤 Профиль]` перед `[❓ Помощь]`), ключ «без имени» переименован в «субъекта нет». Снимок `nameMissing` не создавал.
- `runners/u7-bot/src/ui/open-school-bot.preview.test.ts`: 8 новых кейсов `[ProfileScreenDef, own|ownTemporary|other|otherNoNick|newcomer|manyStreams]` и `[ProfileSettingsScreenDef, unset|set]`; точечный тест «ник — фрагмент-ссылка `https://t.me/<ник>`». `.snap` не тронут.
- `runners/u7-bot/tests/e2e/stale-buttons.e2e.test.ts`: `GUEST_MENU` и `STUDENT_MENU` + «👤 Профиль» перед «❓ Помощь».

#### Красный прогон

| Файл | Причина падения |
|---|---|
| `person-label`, `contact-links`, `study-outcome-text`, `time-zone-choices`, `profile-achievements` (`*.test.ts`) | `Cannot find module './…'`: реализации нет |
| `profile.scode.test.ts`, `profile-settings.scode.test.ts` | `Export named 'ProfileCodes' not found` и `Cannot find module '../time-zone-choices'` |
| `profile.view.test.ts` | 4 падают по существу (заглушка показывает «TODO: название экрана»); 3 «отрицательных» проходят вхолостую, на зелёном они осмысленны |
| `home-menu.scode.test.ts` | 13 из 25 тестов `frontend/home` падают: нет `profile` в дверях, нет `nameMissing` |
| `home-menu.view.test.ts` | 2 падают, нет строки «Имя не указано …» |
| `open-school-bot.preview.test.ts` | 9 падают, 444 проходят: `AppCodeLoaders: экран profile вне сборки набора` |
| `open-school-bot-home.test.ts` | 9 падают: 6 снимков с «👤 Профиль», `nameMissing`, 3 Telegram-теста с кнопками |
| `stale-buttons.e2e.test.ts` | 5 падают: меню без «👤 Профиль» |
| `profile.e2e.test.ts` | оба падают: `нет кнопки «👤 Профиль» в чате` |

- Полный `bun test`: 7311 pass, 52 fail, 7 errors. Все падения относятся к срезу: профиль, меню, снимки меню, `stale-buttons`, `arch:check` (UI-13 — заглушки генератора), NM-01 (нет файлов рядом с тестами).
- Падений в посторонних тестах нет. `ui-app-test-scanner` и `ui-code-scanner` зелёные.
- `biome check` по моим файлам чист. `tsc --noEmit`: ошибки только в файлах профиля — «нет модуля или экспорта» и `Property … does not exist on type '{}'` от заглушки Def (`data: v.object({})`, `params` без `userId`). Ошибок типов в самих тестах нет.
- Новые снимки (`preview.snap`, `nameMissing`) не созданы: тесты падают раньше `toMatchSnapshot`.

#### Проверка тестов на моём прототипе

Я собрал черновую реализацию в копии репо `/tmp/claude-1000/s/116910929742/scratchpad/proto/repo`. Это не поставка, в репо она не попала, каталог может быть очищен. На ней 239 тестов зелёные (профиль, `fe-app`, home, оба e2e, `stale-buttons`, `open-school-bot-home`). Так я проверил допущения о фреймворке и нашёл три расхождения с брифом:

1. **`done` с адресом того же экрана даёт `stayed`, а не `moved`.** Для `setZone` и `resetZone` тест ждёт `{ kind: 'stayed' }`.
2. **`resetZone` без полей вызывает UC с `undefined`.** Тест ждёт `{}` (`toStrictEqual`), поэтому автору нужен `command: () => ({})`.
3. **Форма из одного поля отправляется сразу после принятого ответа.** Итога и «✅ Отправить» нет; замечание схемы показывается при вводе. Отдельно: `TelegramGuests` на любом апдейте без `username` стирает ник (`syncNick`), а `TestUpdates` его не присылает. Поэтому e2e проверяет только пометку «Без имени (имя ещё не указано)», без ника.

#### API, который зафиксировали тесты (автору следовать)

- `PersonLabel.of(person: PersonVo): string`; `PersonVo` экспортируется из `@u7-scl/ui`.
- `ContactLinks.of(person, communityUrl)`:
  - `appendNick(text: TextBuilder)` дописывает ровно `💬 Ник: @ник`, ник — отдельный фрагмент с `link`, без переводов строки по краям;
  - `appendHint(text)` пишет подсказку только при отсутствии допустимого ника;
  - `links(kit: Pick<ViewKit, 'link'>)` возвращает массив кнопок.
- `StudyOutcomeText.of({ status, cause? })`.
- `TimeZoneChoices.list()` возвращает `{ value, label }[]`; `labelOf(zone)` для неизвестной зоны возвращает имя зоны.
- `ProfileAchievements.of({ student, mentor, courses, modules })` с булевыми флагами; я выбрал эту форму, в брифе их состав не задан.
- `ProfileCodes.of({ communityUrl })`.
- Данные карточки: `person` (ровно `uuid, name, nick?, nameSource?`), `createdAt`, `owner`, `studies { rows [{ title?, status, cause? }], more }`, `achievements`, `reviewsReceived?`, `communityUrl`. Данные настроек: `{ timeZone?, zoneLabel? }`; при незаданной зоне данные ровно `{}`.
- Имена полей и действий: форма имени — поле `name`, действие `rename`, выход `renamed`; действия настроек — `setZone` (поле `timeZone`), `resetZone`; кнопки — «✏️ Имя», «⚙️ Настройки», «🕐 Часовой пояс».
- Пример `anonymous` у меню сохраняет ключ (переименовывается только `label`). Нужен новый пример `nameMissing`; приветствие у временного имени «👋 Привет!», в данных `name: ''`.

#### Судьба тестов затронутого модуля (TST-08)

| Файл → тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `home-menu.scode.test.ts` → «имя берётся из профиля субъекта» | удалён, слит | первая строка таблицы `nameMissing`: `name: 'Аскар'` |
| `home-menu.scode.test.ts` → таблица дверей, «человека нет», «отказ listOwnStudents», «шаги» | оставлены, дополнены `profile` | сами себя |
| `home-menu.scode.test.ts` → строка «админ» | оставлена | остаётся единственным местом проверки ветки `isAdmin` |
| `open-school-bot-home.test.ts` → строка «админ» таблицы Telegram | удалена, как в брифе | ветка `isAdmin` покрыта в `home-menu.scode.test.ts` и в домене |
| `home-menu.view.test.ts` → существующие тесты | оставлены с `nameMissing: false` | точные сравнения текста заодно доказывают отсутствие строки «Имя не указано …» при имени |
| `home-menu.view.test.ts` → тест «при имени строки нет» | не писал | дубль этих точных сравнений |
| `open-school-bot.preview.test.ts`, `stale-buttons`, `entry.e2e.test.ts` и остальные e2e | оставлены | `entry.e2e.test.ts` не менял, как в брифе |

#### Прочее

- **Объём.** Тест «состава модуля» и тест «субъекта нет — `throw`» не писал: их нет в таблице. Число тестов выше оценки брифа: `ProfileView` — 7 против 4 (два теста связи и «Отзывов: 0»), `profile.scode` — 21 против ≈ 20, `contact-links` — 8 против 6, меню +5.
- **ARC-14.** Тесты импортируют пакеты, которых нет в `package.json` профиля. `fe-profile`: `@u7-scl/domain`, `@u7-scl/kernel`, `valibot`, `dmg-core`, `dmg-ui`, `@u7-scl/ui`. `fe-profile-chat`: `dmg-ui`, `@u7-scl/ui`. Остальное автор добавит по импортам кода. Резолв в рантайме идёт через корневой `node_modules`, на тесты это не влияет.
- **Расхождений с эталоном поведения** по существующим зелёным тестам нет.
- **Сомнений** по ID и путям нет.
- **Навигация:** поиск по пути «вход → оглавление → лист» нашёл всё нужное (мастер форм — `wizard.ts` пакета `dmg-ui`).

### Green — dmg-ui-author (Opus)

Статус: эскалация. Green сделан, но `bun run check` красный на шаге `tslint`: одна ошибка типов в red-тесте, тест я не правил. Все 7417 тестов проходят, остальные шаги гейта зелёные.

#### Эскалация
`frontend/profile/logic/src/view-profile/profile.scode.test.ts:128` — TS2769. Константа `ROWS` (стр. ~112) объявлена без `as const`, поэтому её `status` имеет тип `string`. Сравнение идёт с `dataOf(screen).studies`, а там тип берётся из Def, где `status` и `cause` — `picklist` значений домена, как требует Р-12 брифа. `toEqual` в bun-types требует тип проверяемого значения. Тестировщик проверял тест на прототипе, где `status: v.string()`, поэтому у него ошибки не было.
- **A (рекомендую):** тестировщик добавляет `as const` к `ROWS` (или тип `ProfileData['studies']['rows']`). Одна строка, поведение теста не меняется.
- **B:** ослабить Def до `v.string()`. Противоречит Р-12 и лишает `StudyOutcomeText` проверки типов. Не делал.

#### Сделано по шагу 2 брифа
**Описание** (`platform/ui/src/profile/`):
- Новые файлы `shared/{person-data,study-data,achievement-data,time-zone-data}.ts`: `PersonVo` (`nameSource` связан с `UserView` через `satisfies`), `StudyOutcomeVo`/`StudyRowVo` (`picklist` с `satisfies` к `StudyOutcome['status']`/`AbandonCause`), `ACHIEVEMENT_KINDS`, `TIME_ZONE_DATA`/`TIME_ZONES`.
- `ProfileScreenDef`: 6 чтений, данные по брифу, действия `rename` (`fields` + `meaning.hint`) и `settings`, выход `renamed`, 6 примеров.
- `ProfileSettingsScreenDef`: `setZone` (`fields` с `picklist` + `meaning`) и `resetZone`, примеры `unset` и `set`.
- `ViewProfileStoryDef`: исход `renamed` с `after: ProfileScreenDef.at({})`, `leads → editProfile`. `EditProfileStoryDef` без исходов. Модуль подключён в `open-school-ui.set.ts`, экспорт — в `index.ts`.
- `home-menu.screen.ts`: данные `nameMissing`, действие `profile`, у примеров добавлен `nameMissing`, `anonymous.label` → «Субъекта нет», новый пример `nameMissing`. `open-menu.story.ts`: в `leads` добавлен `ViewProfileStoryDef`.

**Домен:** `visible: true` в пяти Def (`get-user`, `rename-user`, `set-time-zone`, `get-user-study`, `get-user-review-stats`), по одной строке.

**Код** (`frontend/profile/logic/src/`):
- `ProfileCodes.of(facts)` — класс, `profile-facts.types.ts`, `profile-subject.types.ts`.
- `TimeZoneChoices` с типом в `time-zone-choices.types.ts`; `ProfileAchievements` с типом в `profile-achievements.types.ts`.
- `ProfileScreenCode`: `Promise.all` из 6 чтений, `throw` без субъекта, `Visible.when(data.owner)`, `personOf` отдаёт только `uuid/name/nick/nameSource`.
- `ProfileSettingsScreenCode`: `choices('setZone')`; у `resetZone` — `command: () => ({})`.
- `index.ts` экспортирует `ProfileCodes` и `ProfileFacts`.
- `package.json` — по образцу `fe-school`: `domain`, `fe-app`, `kernel`, `ui`, `dmg-core`, `dmg-ui`, `valibot`.
- `home-menu.scode.ts`: `nameMissing`, пустое имя при временном, дверь `profile`.

**Канал** (`frontend/profile/chat/src/`):
- `ContactLinks`: только `t.me`, ник по `^[A-Za-z0-9_]+$`, константа `CONTACT_TEXTS`.
- `StudyOutcomeText`.
- `ProfileView`: строки Р-13, ссылки третьим аргументом. `ProfileSettingsView`.
- `public.ts` экспортирует только `ContactLinks`.
- `package.json`: `fe-app`, `kernel`, `ui`, `dmg-ui`, `exports "./public"`.
- `home-menu.view.ts`: абзац «Имя не указано — открой «👤 Профиль» и впиши своё.».

**Общее:** `frontend/app/src/person-label.ts` (`PersonLabel`, D-OS-8 в первом предложении JSDoc) и экспорт в `index.ts`.

**Оболочка:** в `open-school-bot.ui-app.ts` добавлены 2 сторис. В `open-school-bot-codes.ts` — `ProfileCodes.of({ communityUrl: facts.communityGroup.url })`. В `open-school-bot-views.ts` — `profileChatViews` в `of` и `ofSet`. `bun install` выполнен.

**Документы:** `docs/architecture/frontend.md` и `ui-module.md` — `PersonLabel` в списке `fe-app` и в исключении «слова чата». `docs/state` перегенерирован и оставлен в дереве: новые страницы `openSchoolUi/profile/`, правки меню и UC.

**Генератор** не запускал: каркас создал тестировщик. Руками — всё перечисленное выше.

#### Отклонения и решения, которых нет в брифе
- **Дополнительные файлы типов:** `time-zone-choices.types.ts` и `profile-achievements.types.ts` (правило «типы — в `*.types.ts`»). `TimeZoneChoices.list()` возвращает `TimeZoneChoice[]` с `value: string`: с `Choice[]` второй red-тест (`time-zone-choices.test.ts:16`) не проходил `tsc`.
- **Новые экспорты из `@u7-scl/ui`:** `STUDY_ROWS_SHOWN = 3` — общий предел для Def (`maxLength`) и кода; `StudyOutcomeVo` — тип для `StudyOutcomeText`.
- **`ContactLinks.hasNick`** — сверх API, закреплённого тестами. Нужен виду: без него при отсутствии ника получались пустые строки и абзацы.
- **`runners/u7-bot/package.json`:** две зависимости, которые тестировщик дописал в конец, переставил по алфавиту.
- **Свои решения по текстам:**
  - карточка разбита на группы — имя и пометка; ник, дата и достижения; потоки; отзывы; подсказка;
  - подписи строк жирные, по `channel-package-view.md`;
  - экран настроек начинается с заголовка «⚙️ Настройки»;
  - подсказки сторис и экранов, у двери меню `profile` своя подсказка «Твоё имя, достижения и настройки — так тебя видят другие». Без неё дверь взяла бы подсказку сторис «Кто этот человек и как с ним связаться», а для своего профиля она звучит странно.
- **Упоминания `telegramId`:** из моих комментариев убрал (критерий 7). Остались только в `profile-world.test-kit.ts` тестировщика — там они нужны тесту приватности.

#### Проверки
- `bun run check`: `dmg:check`, `agents:check`, `docs:check`, `docs:links`, `docs:gen --check`, `lint` зелёные; `tslint` красный — 1 ошибка, описана в эскалации.
- Шаги после `tslint` прогнал отдельно:
  - `arch:check` — 0 нарушений (open-school и project);
  - `gen:e2e` — 5 pass;
  - `bun test` — 7417 pass, 0 fail, включая e2e профиля и NM-01;
  - `biome` — 0 ошибок; 4 предупреждения в файлах, которых я не касался.
- `bun run graph`: было 656 узлов и 1140 рёбер, стало 666 и 1159 (+10/+19).
  - Узлы: модуль, 2 сторис, 2 экрана, 5 действий (`rename`, `settings`, `setZone`, `resetZone`, `homeMenu/profile`).
  - Рёбра: `reads` 6+1, `invokes` 3, `leadsTo` 2, `leads` 2, `includes` 4, `redirects` 1.
  - Отдельных узлов для выхода и исхода нет, поэтому узлов меньше, чем перечислено в ожидании брифа.
- Критерии-grep: `Р-N`/`Q-N`/«бриф» — пусто; `'Без имени'` — пусто; `getUserMentoring` — только в тестах; `git diff platform/domain` — ровно пять строк `visible: true`, `backend/` не тронут.
- Снимки — 9 новых, тексты сверил с брифом:
  - карточка `own`: «👤 Марина Иванова / ℹ️ Так твой профиль видят другие. / 💬 Ник: @marina_u7 / 📅 В школе с: 03.03.2026 / 🏅 Достижения: 🎓 студент · 🧑‍🏫 ментор / 📚 Потоки: • «…» — учится … / 📥 Отзывов получено: 4 / [✏️ Имя] [⚙️ Настройки]»;
  - `ownTemporary`: «👤 Без имени (имя ещё не указано) · @newbie_42»;
  - `other`: кнопка «✉️ Написать» на `https://t.me/marina_u7`;
  - `otherNoNick`: подсказка Р-10 дословно и «👥 Группа сообщества»;
  - `newcomer`: без строк достижений, потоков и отзывов;
  - `manyStreams`: «• поток не найден — снят ментором» и «… и ещё 2»;
  - настройки: «🕐 Часовой пояс: не задан — время показываю по зоне школы» / «Уральск» + [🏫 По зоне школы];
  - меню `nameMissing`: «👋 Привет! … Имя не указано — открой «👤 Профиль» и впиши своё.».

#### Правки red-тестов и мира
Нет.

#### Сомнение
`frontend/profile/chat/src/view-profile/profile.view.ts` → карточка — одно сообщение, у чужого кнопка-ссылка идёт последней. Когда Ф9 добавит кнопки окон, ряды и ссылки будут делить `options.max` → стоит заранее решить про ряды через `ViewRows` → дешевле сейчас, чем при добавлении в Ф9.

#### Навигация
`toEqual` в bun-types требует тип проверяемого значения → `node_modules/bun-types/test.d.ts:1036-1037`.

### Ревью — dmg-reviewer (Opus, high)

Статус: готово

Срез profile-card (Ф8) можно коммитить после одной дешёвой правки DOM-18 в коде меню. Остальное — мелочи и вопросы, коммит они не блокируют.

Severity — по роли: blocker/major → error, minor → warn, question → info. Blocker нет. Major один, и его форму задал сам бриф (Р-11).

#### Замечания

| ID | файл:строка | суть | severity |
|---|---|---|---|
| DOM-18, DOM-09 | frontend/home/logic/src/open-menu/home-menu.scode.ts:65-66 | Меню решает по полю `view().nameSource === 'default'`, а у `UserAr` для этого уже есть метод-вопрос `isNameDefault()` («человека стоит попросить назвать себя», user.ar.ts:141, есть тест домена). Правило требует решать вопросом `ReadonlyAr`, а не ветвлением по `view()`. Предложение: добавить `'isNameDefault'` в `HomeSubject` (home-subject.types.ts) и звать его. В test-kit (home-world.test-kit.ts:16,26,33) заменить `nameSource` у сида на `isNameDefault()` в подделке. Тесты меню не меняются по смыслу. Бриф Р-11 сам предписал `view().nameSource`, автор сделал по брифу; правка ~5 строк. | major (error) |
| CODE-04 | platform/ui/src/profile/view-profile/profile.screen.ts:69-76 | JSDoc Def почти дословно повторяет `description` (свой/чужой, декоративные чтения). У эталона `school-hub.screen.ts` — 2 строки. Предложение: сжать до 1–2 строк о том, чего нет в `description`. | minor (warn) |
| — (критерий 7 брифа) | profile.scode.test.ts:35,170; profile-world.test-kit.ts:29,45 | Греп-критерии «пусто» для `getUserMentoring` и `telegramId` буквально не пусты. Совпадения только в тестах: фикстура с `telegramId` нужна тесту приватности, `getUserMentoring` — тесту цены чтений. В рабочем коде пусто, смысл критерия выполнен. Предложение: уточнить формулировку критерия в Ф9 (`--exclude=*.test*`). | minor (warn) |
| ux § 9 | frontend/profile/chat/src/view-profile/profile.view.ts:68-72 | У владельца без ника нет строки «Ника в Telegram нет, напрямую не написать…», а другие её видят. При этом владелец читает «ℹ️ Так твой профиль видят другие». Так решил бриф (Р-10, «Режим владельца»), но это расходится с «Что видят о тебе другие, видишь и ты». Тест «строки одинаковы» (profile.view.test.ts:74) берёт только данные с ником. Вопрос оркестратору: показывать ли владельцу эту строку (без кнопки)? Она ещё и подтолкнёт его завести ник. | question (info) |
| — (UX) | снимок `profile ownTemporary` | У временного имени ник показан дважды: в подписи «Без имени (имя ещё не указано) · @newbie_42» и строкой «💬 Ник: @newbie_42». Это следствие Р-9 и Р-13 вместе. Вопрос для ручной проверки Ф8. | question (info) |

#### Отклонения автора от брифа

Все принимаю.

- **Доп. `*.types.ts`** (`TimeZoneChoice`, `AchievementSources`) — по правилу проекта «типы — в `*.types.ts`». Замечаний нет.
- **Экспорт `STUDY_ROWS_SHOWN` и `StudyOutcomeVo` из `@u7-scl/ui`.** `STUDY_ROWS_SHOWN` — один источник для `maxLength` в Def и для среза в коде. `StudyOutcomeVo` — общий тип строки исхода для `StudyOutcomeText` и Ф9. Полноту статусов держит `tsc` через `rowOf` (`status: row.status`). Принимаю.
- **`ContactLinks.hasNick`** нужен виду для разбивки строк: методы кирпича не ставят переводы по краям. Его покрывают `profile.view.test.ts` (связь, «владельцу без ника»). Мелочь: проверка двойная — `appendNick`/`appendHint` и сами ничего не делают при «не своём» случае. Можно оставить.
- **Своя подсказка двери `profile`.** Чеклист § 5 велит брать подсказку двери у сторис-цели. Но D-UI-107 разрешает своей подсказке действия победить, и здесь это оправдано: `hint` у `viewProfile` («Кто этот человек и как с ним связаться») про чужого, а дверь меню ведёт к своему. Принимаю.
- **Жирные подписи и группы абзацами** прямо по `channel-package-view.md` («подпись: значение», группы через абзац). Не отклонение, а норма.
- **Заголовок «⚙️ Настройки»** = `ProfileSettingsScreenDef.label`, одно место. Принимаю.

#### Сомнение автора: ряды кнопок (`ViewRows`) — сейчас или в Ф9

Рекомендую Ф9. Сейчас у владельца две кнопки, а у чужого кнопок действий нет, только ссылка. Ф9 добавит «📥 Отзывы» и кнопки окон достижений, и тогда группировку всё равно придётся решать заново. Снимок рядов не различает, так что раннее решение ничего не проверяет. Цена отложить — ноль.

#### Сверка по брифу

- **Читаемость графа** (страницы `docs/state/openSchoolUi/profile/*`, `home/*`). Все рёбра на месте: `homeMenu.profile` → `profile`; `openMenu` → `leads` → `viewProfile`; `profile.settings` → `profileSettings`; `viewProfile` → `leads` → `editProfile`; исход `renamed` направлен на `profile` с `params {}`. У `profile` параметр `userId?` виден в `params`. `section: true` (UI-37 — до Ф11). Числа 656/1140 → 666/1159: +10 узлов = модуль, 2 сторис, 2 экрана, 5 действий. С ожиданием брифа сходится: выход и исход — свойства, а не узлы.
- **Чеклист `frontend-tasks-status.md` § 5.** `owner` — это показ, а не право: `renameUser` меняет только субъекта, защиту держит UC. Скрытие через `Visible.when`. Подпись «Назад» не занята. У полей формы есть смысл (имя — из UC плюс `hint`, зона — `label`/`hint`/текст отказа). Условий по каналу нет. Нарушений нет, кроме обсуждённой подсказки двери.
- **ux § 9.** Код отдаёт владельцу и чужому одинаковые данные, кроме `owner` (тест profile.scode.test.ts:95). Вид даёт одинаковые строки, кроме пометки — расхождение для владельца без ника см. question выше.
- **Приватность.** `personOf` берёт только `uuid`/`name`/`nick`/`nameSource`, тест ключей есть, `telegramId` в фикстуре — для проверки.
- **UI-32.** `public.ts` экспортирует только `ContactLinks`, `index.ts` — только реестр видов, `exports` `./public` есть.
- **Критерии приёмки.** 1, 8, 9 — греп чист (в `platform/domain` ровно 5 строк `visible: true`; `backend/` и `data/` не тронуты). 7 — см. minor выше. Остальные покрыты названными тестами.
- **TST-08/09, тесты затронутых модулей целиком** (profile logic/chat, `person-label`, home logic/chat, тесты оболочки меню). Правило имени, `picklist` и состав Def тесты не повторяют. Порядок достижений владеет `ProfileAchievements`. Тест кода с `fullWorld` — позитивная проводка источников; он нужен, потому что таблица отказов проверяет только `not.toContain`. Удалений сверх таблицы нет. Строка «админ» в open-school-bot-home.test.ts удалена: покрыта home-menu.scode.test.ts:81 и `user.ar.test.ts:335` — сходится с таблицей «Судьба». Своим прогоном `bun test frontend/profile frontend/app/src/person-label.test.ts frontend/home`: 93 pass.
- **Документы.** `frontend.md:10` и `ui-module.md:61` обновлены; `docs/state` перегенерирован, изменения объявленного объяснены брифом.

Проверенные ID: DOM-18, DOM-09, CODE-01, CODE-04, TST-04, TST-05, TST-08, TST-09, ARC-14, UI-32 (глазами), D-OS-8, D-90, D-UI-107, D-UI-120, ux § 9, чеклист `frontend-tasks-status.md` § 5.

#### Дубль вне границ

- Состав дверей меню проверяется на трёх уровнях: `home-menu.scode.test.ts` (владелец), `runners/u7-bot/src/ui/open-school-bot-home.test.ts` (подписи для студента и ментора плюс тест сбоя порта) и `runners/u7-bot/tests/e2e/stale-buttons.e2e.test.ts` (`GUEST_MENU`, `STUDENT_MENU`). Бриф оставил осознанно («боевой путь прав»), но каждая новая дверь правит три файла. Кандидат на сокращение, когда тестами оболочки займётся трек `test-audit-u7`.
- Слова исхода совпадают в `frontend/streams/chat/src/choose-next/outcome-words.ts` и `frontend/app/src/study-status-lines.ts`. Бриф уже отметил (Р-12), сводить после Ф9.

#### Итог

Коммитить можно после правки DOM-18. Её форму задал бриф, так что решает оркестратор; рекомендую поправить сейчас, это ~5 строк. Остальное коммит не блокирует.

- Проверки: `git status`, `git diff`, `git ls-files --others`; греп-критерии брифа 1, 7, 8, 9; `bun test frontend/profile frontend/app/src/person-label.test.ts frontend/home` — 93 pass. Весь `check` не запускал: гейт зелёный по брифу вызова.
- Эскалации: нет.
- Сомнение: бриф Р-11 → велит `view().nameSource` вопреки DOM-18 → `isNameDefault()` у `UserAr` → один вопрос домена вместо копии правила в UI. Для брифов Ф9–Ф11 стоит сначала искать метод-вопрос Ar, а не поле `view()`.
- Навигация: нет.
