# Бриф: Ф4 «Отзывы потока и уведомления»

Трек — [spec.md](../spec.md) (Р-5, Р-6, Р-8, ФР-4, ФР-5, ФР-9), [plan.md](../plan.md) «Фаза 4». Режим: экран — «По образцу» (`schoolReviews`, хаб Ф3), уведомления — «Стандарт» (образец `courses`: `wishInvited`, `wishConfirmed`). Черновик — `dmg-tech-lead` (Opus), 2026-11-27. Сверено чтением с u7-school `0166f6a6f`, `dmg-ui` `v0.11.0`, брифом Ф3, образцом `courses` и старыми `invite.story.ts`, `review-notify.story.ts`, `scope-reviews.story.ts`, `review-render.ts`, `ui-spec.md` S01/S07.

В Ф4 модуль `peer-review` входит в `OpenSchoolBotUiAppDef`: сторис `writeReviews` (Ф3) и `readScopeReviews` (новая), три уведомления. Достижимы экраны только по ссылкам уведомлений (и `/link`). Кнопки меню и карточки потока пока ведут в старый механизм (Ф5). Старые `InviteStory` и `ReviewNotifyStory` удаляются в том же коммите (Р-5): иначе уведомления придут дважды.

## Границы

- **Описание** (`platform/ui/src/peer-review/**`):
  - новое: `read-scope-reviews/{read-scope-reviews.story,scope-reviews.screen,review-received.notification}.ts`, `write-reviews/{subject-invited,mentor-invited}.notification.ts`;
  - правки: `peer-review.ui-module.ts` (дописывает генератор), `shared/review-data.ts:20-24` (П-25), `platform/ui/src/index.ts` (маркер `// gen:exports`).
- **Код и канал:**
  - `frontend/peer-review/logic/src/` — `read-scope-reviews/scope-reviews.scode{,.test}.ts`, `read-scope-reviews/review-received.ncode{,.test}.ts`, `write-reviews/{subject,mentor}-invited.ncode{,.test}.ts`, `peer-review-codes.ts`, тест-киты;
  - `frontend/peer-review/chat/src/` — представления по тем же путям, `peer-review-chat.views.ts`, `shared/campaign-profiles.types.ts`, `shared/stream-fate-profile.ts` (тексты приглашений), `shared/review-texts.ts` (подписи исходов и ролей).
- **Оболочка:**
  - `runners/u7-bot/src/ui/open-school-bot.ui-app.ts:23-30` — `stories`, `notifications`;
  - `open-school-bot-codes.ts:13-30`, `open-school-bot-views.ts:14-27` — модуль в `of`;
  - `open-school-bot.ui-app.test.ts`, `open-school-bot.preview.test.ts` и `.snap`.
- **Мост** (только это):
  - `runners/u7-bot/src/bridge/bridge.const.ts:79-120` — строки `LEGACY_EXIT_CODES` и новая константа `CONVERSATION_EXITS` (П-26);
  - `bridge.const.test.ts`, `legacy-exits.test.ts`.
- **Старый контроллер:**
  - удалить `controllers/peer-review/stories/{invite.story,invite.story.test,review-notify.story,review-notify.story.test}.ts`;
  - правки: `controllers/peer-review/controller.ts` (список, шапка), `controller.test.ts`.
- **E2E** (`runners/u7-bot/tests/e2e/`):
  - новый `peer-review-notifications.e2e.test.ts`;
  - удалить `peer-review-notify.e2e.test.ts`;
  - переписать `peer-review-campaign.e2e.test.ts` (П-31).
- **Домен — только комментарии:** `platform/domain/src/peer-review/peer-review.module.ts:15-19`, `contract.ts:12`, `contract.ts:42`. Схемы, UC и `visible` не меняются (`listScopeReviews` уже `visible: true` — `review/uc/list-scope-reviews.uc.ts:22`).
- **Не трогать:**
  - `ScopeReviewsStory`, `CampaignStory`, `MyReviewsStory`, `ReviewsForMeStory`, `review-render.ts`, `campaign-profiles.ts`, `ui-spec.md`, `Routes.peerReview` — живут до Ф5/Ф6;
  - `bridge/**`, кроме перечисленного выше; `update-routes.ts`, `bot-dispatcher.ts`;
  - `legacy-ui/**`, модули `school` и `courses`, `review-campaign.events.ts` (там `ФР-5`, C-DEBT-62);
  - `data/`, пакеты `dmg-core` и `dmg-ui`.

## Решения брифа

- **П-22. Состав — сторис `readScopeReviews` из одного экрана `scopeReviews` (S07).**
  - Генератор: `gen story peer-review read-scope-reviews scope-reviews`.
  - `callers: ['user']`: UI-01 — `listScopeReviews` только `user` (`list-scope-reviews.uc.ts:21`).
  - `leads` нет. Исход один — `toStream`, без `after` (выход принимает мост, П-26).
  - Id узлов — `openSchoolUi/peer-review/readScopeReviews`, `openSchoolUi/peer-review/scopeReviews`.
  - Подпись экрана — «💬 Отзывы потока»: она же подпись ссылки уведомления (`conversation-replies.ts:85-92`).
- **П-23. Адрес, чтения и отказ.**
  - `params: v.strictObject({ streamId: F.uuid('потока'), page: целое ≥ 0 })` — UI-19, как у `schoolReviews` (`school-reviews.screen.ts:61-68`).
  - `reads: [GetStreamUcDef, ListScopeReviewsUcDef, GetUsersByIdsUcDef]`, порядок такой:
    1. `getStream({ streamId })`. Отказ (`NOT_FOUND`, `get-stream.uc.ts:33`) — `load` возвращает `err`: вид отказа беседы с текстом ошибки («Поток не найден»), «Повторить», «В начало», «Назад» при непустом пути (`screen-composer.ts:69-74,91-100`). Отзывы не читаются.
    2. `listScopeReviews({ scopeIds: [streamId] })` без фильтра.
    3. `getUsersByIds` одним запросом — только по id адресатов и авторов показанной страницы. При пустой странице не зовётся (порог UC — 100 id, `get-users-by-ids.uc.ts:12`).
  - Отвергнуто: состояние `missing` с кнопкой. Ему нужен выход «В главное меню» и пример, а вид отказа уже даёт «В начало». Скрывать существование потока незачем: `getStream` — `allowAll`.
- **П-24. Страницы целыми отзывами — по бюджету текста в коде экрана.**
  - Список отзывов раскладывается в порядке выхода UC: группы по адресатам в порядке первого появления, внутри — по времени (`scope-reviews.dqs.ts:15-40`).
  - Страницы режутся жадно: новая начинается, если на текущей уже `ScopeReviewsScreenCode.PAGE_MAX_REVIEWS` отзывов или сумма `text.length` с очередным превысит `PAGE_TEXT_BUDGET`. Отзыв длиннее бюджета занимает страницу один.
  - Стартовые значения — 2800 и 8. Единица та же, что у `REVIEW_TEXT_MAX_LENGTH` (длина строки, `v.maxLength`). Это доза чтения, а не лимит мессенджера, поэтому D-UI-100 не нарушен.
  - Номер за концом — последняя страница; фактическая кладётся в `data.page`, у пустого списка `pages: 1`.
  - Числа держит CH-01 на худших примерах `longSingle` и `fullPage` (П-25). Не уложились — уменьшить бюджет, а не резать текст.
  - Отвергнуто:
    - фиксированное число отзывов на страницу с разбиением страницы представлением на несколько сообщений: каждое листание шлёт до 8 сообщений (стена текста, как в П-18 Ф3);
    - один отзыв на страницу, как у `schoolReviews`: у потока на 10 студентов это десятки страниц, а группировки не видно.
  - Старое листание по лимиту Telegram (`legacy-ui/bot/page-nav.ts:22-28`) и кэш `DialogCache` (`scope-reviews.story.ts:57-58`) не переносятся.
- **П-25. Данные S07 и группировка.**
  - `data`: `title` (название потока), `page`, `pages`, `groups[]`. Группа — один адресат на странице: `name?`, `role` (`ReviewSide`), `reviews[]`. Отзыв: `author?`, `authorRole` (`ReviewSide`), `authorOutcome?` (`StudentOutcomeSchema` из контракта), `text` — `F.sensitive` (как `ReviewSnapshotSchema.text`, `review.types.ts:28`).
  - Группа, разрезанная границей страницы, начинается на следующей странице с той же шапкой адресата.
  - Роли считает код из `direction`: `student_mentor` — адресат `mentor`, автор `student`; `mentor_student` — наоборот; `student_student` — оба `student` (как `review-render.ts:11-23`).
  - `authorOutcome` передаётся как есть. У автора-ментора его нет по построению домена (`review-draft.dqs.ts:23-31`), лишней проверки не пишем.
  - Имени нет — поля нет; представление пишет «неизвестно».
  - `review-data.ts`: общий picklist `ReviewSide` (`'mentor' | 'student'`, «роль в отзыве»). `ReviewRecipientRole` становится `v.pipe(ReviewSide, v.description(…))` — одна правка строк `:20-24`, второго списка значений нет.
  - Примеры: `empty`, `grouped` (два адресата; ментор и студент; исходы completed_passed, dropped; автор-ментор без исхода), `paged` (стр. 2/3), `unknownNames`, `longSingle` (один отзыв ровно `REVIEW_TEXT_MAX_LENGTH`, `repeat`/`slice`; имена ~40, название ~80), `fullPage` (8 отзывов на сумму ~2800, каждый — новый адресат, имена ~40). Тексты вымышленные.
- **П-26. Выход «К потоку» и порт моста — в Ф4.**
  - Экран: `exits.toStream` с `data: v.object({ streamId: F.uuid('потока') })`; действие `toStream` («⬅️ К потоку»), доступно всегда, когда экран открылся. `prev`/`next` («◀️ Пред.» / «След. ▶️») — свой адрес `page ± 1`, скрыты на краях, как `school-reviews.scode.ts:38-52`.
  - `LEGACY_EXIT_CODES` получает две строки:
    - `ids.screen(ScopeReviewsScreenDef)` → `toStream: ExitCodeById.of(ScopeReviewsScreenDef.exits.toStream.data, 'streamId', Routes.stream.view)` (`routes.ts:29`);
    - `ids.screen(ReviewHubScreenDef)` → `mainMenu: toMainMenu`.
  - Почему в Ф4, а не в Ф5:
    - `bridge.const.test.ts:31-47` требует строку на каждый выход исходов сторис приложения, а сторис входят в приложение в Ф4;
    - без строк «К потоку» с экрана, открытого ссылкой, ушёл бы в `back` с пустым путём.
  - Выходы `sent`/`updated` (`write-reviews.story.ts:27-36`) в старый механизм не идут. Беседа сначала предлагает каждый выход порту (`conversation-outcomes.ts:177-185`), отказ (`legacy-exits.ts:14-21`) ведёт к `after: back`.
  - Признак таких выходов — новая константа `bridge.const.ts`: `CONVERSATION_EXITS: ReadonlyMap<string, ReadonlySet<string>>` = `{ ids.screen(ReviewInputScreenDef): {'sent','updated'} }` («выходы, которые беседа исполняет сама; в старый механизм не идут»).
  - Тест порта, два правила:
    - объединение `LEGACY_EXIT_CODES` и `CONVERSATION_EXITS` по каждому экрану равно выходам исходов;
    - пересечение пусто.
  - Отвергнуто:
    - признак по `after` исхода: у `mainMenu` школы `after` тоже нет (`open-school-bot.ui-app.test.ts:51-55`), а он идёт старому;
    - список внутри теста: знание о выходах нужно и коду моста Ф5.
  - Переиграть — одна константа. Если таких выходов станет много (`streams`, `learning`), признак можно поднять в пакет — идея к `dmg-ui`.
- **П-27. Три `NotificationDef` — по образцу `courses`.**
  - Модуль-владелец — `peer-review`, ссылки — на свои экраны. UI-36 касается только чужого модуля (`dmg-ui` `docs/reference/rules.md:28`), поэтому ссылка на не-`start` `reviewCampaign` допустима.

    | Def (файл) | `event` | `recipients` | `reads` | `data` | `links` (код) |
    |---|---|---|---|---|---|
    | `subjectInvited` (`write-reviews/subject-invited.notification.ts`) | `ReviewCampaignEvents.created` | `{ from: 'payload', fields: ['subjectId'] }` | `GetStreamUcDef` | `context`, `title`, `outcome` | `ReviewCampaignScreenDef.at({ campaignId })` |
    | `mentorInvited` (`write-reviews/mentor-invited.notification.ts`) | то же | `fields: ['mentorId']` | `GetStreamUcDef`, `GetUsersByIdsUcDef` | `context`, `title`, `outcome`, `name?` | то же |
    | `reviewReceived` (`read-scope-reviews/review-received.notification.ts`) | `ReviewEvents.created` | `fields: ['recipientId']` | `GetUsersByIdsUcDef` | `name?`, `relation` (`'classmate' \| 'student' \| 'mentor'`, локальный picklist) | `ScopeReviewsScreenDef.at({ streamId: scopeId, page: 0 })` |

  - Два Def на одно событие: `load({ payload, read })` не знает получателя (`story-screen-notification.md:124`), а тексты субъекту и ментору разные (ФР-5).
  - Перечисления `context`, `subjectOutcome`, `direction → relation` берутся из payload, как `kind` у `wish-invited.ncode.ts:110-118`. Название потока и имена читаются от имени получателя (D-UI-23).
  - Отказ `getStream` или `getUsersByIds` — `err`, уведомления нет (`ui-notifier.ts:99-104`, образец `wish-confirmed.ncode.ts:149-151`). Пустой ответ `getUsersByIds` — данные без `name`.
  - Перезапись события не даёт: `ReviewAr.overwrite` (`review/review.ar.ts:89`) без событий, `created` — только в `create` (`:59-80`); закреплено `review.ar.test.ts:103` и `backend/peer-review/src/review/uc/create-review.uc.test.ts:126`. Уведомлению нечего фильтровать.
- **П-28. Тексты уведомлений.**
  - Представление уведомления возвращает строку (`chat-ui` `view/view.types.ts:91-93`), поэтому без стилей.
  - Тексты приглашений — в профиле кампании: в `CampaignProfile` (`campaign-profiles.types.ts:22-53`) два метода, `subjectInvite(title, outcome): string` и `mentorInvite(title, outcome, name | undefined): string`. В `stream-fate-profile.ts` переносятся тексты `invite.story.ts:108-135` без MarkdownV2. Представления берут профиль через `CampaignProfiles` по `data.context`, как экраны Ф3 (П-17 Ф3).
  - `reviewReceived` — в `review-received.view.ts`:
    - с именем — «✍️ У тебя новый отзыв — автор {name}, {роль}.»;
    - без имени — «✍️ У тебя новый отзыв — его написал {роль}.»;
    - роль: `classmate` — «твой соученик», `student` — «твой студент», `mentor` — «твой ментор» (`review-notify.story.ts:64-75`).
  - Подписи исходов S07 («завершил и прошел», «завершил и не прошел», «забросил», «не начал», `review-render.ts:26-31`) и ролей («студент», «ментор») — в `chat/src/shared/review-texts.ts`.
  - Подписи кнопок-ссылок — `label` экрана-цели: «Окно отзывов» (`review-campaign.screen.ts:72`) и «💬 Отзывы потока». Подпись экрана Ф3 не меняем.
  - Примеры:
    - `subjectInvited`: `completed`, `dropped`, `neverStarted`;
    - `mentorInvited`: `completed`, `left`, `noName`;
    - `reviewReceived`: `classmate`, `student`, `mentor`, `noName`.
- **П-29. Пропуски доставки.**
  - Получатель без Telegram — это человек без профиля: `telegramId` у пользователя обязателен (`user/user/user.state.ts:45-50`). Тогда `TelegramPeople.peerOf` даёт `undefined` (`runners/u7-bot/src/ui/telegram-people.ts:25-30`), и `Conversations.deliver` пишет `noPeer` без данных и не шлёт (`chat-ui` `conversation/conversations.ts:141-145`). Своего кода нет, проверка — e2e.
  - Поток недоступен — оба приглашения не уходят (отказ `getStream`, как `invite.story.ts:62-74`).
  - Профиль автора отзыва не найден:
    - **было** — уведомление не уходило (`review-notify.story.ts:47-55`);
    - **станет** — уходит без имени (образец `wishConfirmed` `noName`); ошибку ради пропуска не выдумываем.
    - Переиграть дёшево — представление и код.
- **П-30. Модуль в приложении.**
  - `OpenSchoolBotUiAppDef.stories` (`open-school-bot.ui-app.ts:23-29`): `+ WriteReviewsStoryDef, ReadScopeReviewsStoryDef`.
  - `notifications` (`:30`): `+ SubjectInvitedNotificationDef, MentorInvitedNotificationDef, ReviewReceivedNotificationDef`.
  - `OpenSchoolBotCodes.modules()` получает `peerReviewCodes()`, `ofSet` — те же модули. `OpenSchoolBotViews.of` получает `peerReviewChatViews`, `ofSet` — тот же список.
  - Достижимость UI-07 (`rules.md:24`):
    - `reviewCampaign` — ссылка приглашения;
    - `reviewHub` — действие `hub`;
    - `reviewInput` — `open` кампании или хаба;
    - `reviewGuide` — `guide`;
    - `scopeReviews` — ссылка `reviewReceived`.
  - Входов `entries` нет: меню — Ф5.
  - Ввод текста на `reviewInput`, открытом ссылкой, уже идёт беседе: нажатие ссылки ставит якорь `hold` (`bot-dispatcher.ts:67-92`, правило «текст — владельцу» `update-routes.ts:51-52`). Исключение — у старой сессии есть `input` (Риски, Ф5).
- **П-31. Удаление старого и e2e — один коммит.**
  - `controller.ts:22-34`: убрать `new InviteStory()` и `new ReviewNotifyStory()` и их импорты, поправить шапку `:9-18`. Подписки старого контроллера собираются из списка сторис (`legacy-ui/ui-controller.ts:21-22`, `legacy-ui/ui-app.ts:69-83`), у оставшихся сторис подписок нет (`grep getEventSubscriptions` — только два удаляемых файла). Дубля не будет, `PeerReviewController` живёт до Ф6.
  - `controller.test.ts:5-18` — список без `invite` и `review-notify`.
  - Удалить `invite.story{,.test}.ts`, `review-notify.story{,.test}.ts`, `tests/e2e/peer-review-notify.e2e.test.ts`.
  - `peer-review-campaign.e2e.test.ts`:
    - тест `:77`: шаг 2 `:86-116` (тексты и коды приглашений) удалить; шаг 3 `:118-137` нажимает `Routes.peerReview.campaignList(campaign.uuid)`. Кампания — `app.reviewCampaignRepo.findBySubject(STREAM_ID, SUBJECT_USER_ID)` после `waitUntil`, как `peer-review-notify.e2e.test.ts:62-65`. Это тот же код, что несут живые старые приглашения в чатах, — путь живёт до Ф5;
    - тест `:310`: шаг 2 `:319-329` удалить, шаг 3 `:331` — тот же приём для `DROPPED_USER_ID`;
    - `describe` `:429-529` и `:531-574` переносятся в новый e2e на `UiChatWorld` (П-32) вместе с `NEVER_STARTED_WORLD` (`:377-404`) и `storedCampaigns` (`:419-427`);
    - неиспользуемое удалить (biome).
  - Почему одним коммитом: уведомления в приложении при живых старых сторис дали бы дубль, а удаление без новых оставило бы людей без приглашений.
- **П-32. Тесты и киты.**
  - Тесты кодов уведомлений — подставной порт чтения, как `ReadStub` (`frontend/courses/logic/src/courses-invites.test-kit.ts:53-73`). Чужой тест-кит импортировать нельзя (UI-32), поэтому класс копируется в `peer-review-campaigns.test-kit.ts`; дубль — идея к `dmg-ui` (`discussion.md`).
  - Код экрана — `RuntimeKit` и `PeerReviewTestSet`, как в Ф3.
  - E2E — образец `wish-notifications.e2e.test.ts`:
    - содержимое и ссылки — `UiChatWorld`;
    - «ровно одно, не старым механизмом» — `BridgeWorld` (в нём старый `PeerReviewController`, `tests/helpers/bridge-world.ts:303-353`);
    - «ничего не придёт» — `Bun.sleep(QUIET_MS)`.
  - Повтор конверта e2e не проверяем: это отсев беседы (`conversation-notices.ts:47-52`, D-UI-56), урок `courses` (summary, строка Ф5 «тот же конверт дважды — удалён в ревью»).
- **П-33. Комментарии и долг.**
  - Домен — только комментарии CODE-04:
    - `peer-review.module.ts:15-19`: «уведомление адресату — `NotificationDef` UI на `ReviewEvents.created`, не ER модуля»;
    - `contract.ts:12`: «Кто: уведомление UI `reviewReceived`»;
    - `contract.ts:42`: дописать «уведомления приглашений UI».
  - Запись C-DEBT-45 (`conductor/debt/code.md`, «Место»): убрать `peer-review/stories/invite.story` — маркер `ФР-6` уходит с файлом (`invite.story.ts:39`). Правит оркестратор в том же коммите; проверку даёт `arch:check` (`DebtChecker`).

## Состав

| Узел | `params` | `reads` | Действия → цель | Исход / ссылка |
|---|---|---|---|---|
| сторис `readScopeReviews` (`start` — `scopeReviews`) | — | — | — | `toStream` ← `scopeReviews.exits.toStream` |
| экран `scopeReviews` (S07) | `{ streamId, page }` | `getStream`, `listScopeReviews`, `getUsersByIds` | `prev`/`next` → свой адрес; `toStream` → выход `{ streamId }` | — |
| `subjectInvited` | — | `getStream` | — | → `reviewCampaign` |
| `mentorInvited` | — | `getStream`, `getUsersByIds` | — | → `reviewCampaign` |
| `reviewReceived` | — | `getUsersByIds` | — | → `scopeReviews` `page: 0` |

`hint` нужен у сторис, экрана и действий (UI-13, D-UI-100), `description` — у полей (UI-14).

## Шаги

1. **Каркас и Def** (`dmg-ui-author`, Sonnet).
   - Генератор, сначала dry-run, затем `--write` подряд, без коммита между ними:
     - `bun run gen story peer-review read-scope-reviews scope-reviews`;
     - `bun run gen notification peer-review write-reviews subject-invited`;
     - `… write-reviews mentor-invited`;
     - `… read-scope-reviews review-received`.
   - Заглушка `event` уведомления не собирается, заполнить сразу (`gen-kinds.md:123`).
   - Def и примеры — по П-22…П-28.
   - Руками: `ReviewSide` (П-25), приложение и реестры (П-30), `LEGACY_EXIT_CODES` и `CONVERSATION_EXITS` (П-26), методы профиля (типы).
   - `arch:check` — 0 нарушений, в том числе UI-07, UI-18, UI-36. Код и представления — заглушки.
2. **Red** (`dmg-test-designer`, Sonnet `high`). Сценарии:
   - **`scopeReviews` (`RuntimeKit`):**
     - `getStream` `NOT_FOUND` — `refused`, `listScopeReviews` не вызван;
     - вход `listScopeReviews` — `{ scopeIds: [streamId] }`;
     - пусто — `groups: []`, `pages: 1`, `getUsersByIds` не вызван, `prev`/`next` скрыты, `toStream` доступен;
     - группы в порядке UC;
     - роли по трём `direction`;
     - исход у автора-студента; автор-ментор без него;
     - `getUsersByIds` — один вызов, только id страницы;
     - имени нет — поля нет;
     - раскладка: тексты 1500 + 1500 + 1500 — страницы 2 + 1; отзыв 3500 — своя страница; 9 коротких — 8 + 1; каждый отзыв ровно на одной странице;
     - группа, разрезанная границей, — на обеих страницах;
     - `page: 99` — последняя, `data.page` фактический;
     - `prev`/`next` — `page ± 1`, скрыты на краях;
     - `toStream` — выход с `{ streamId }` из `params`;
     - длины — из констант кода экрана и контракта.
   - **Коды уведомлений (`ReadStub`):**
     - `subjectInvited`: данные (`context`, `title` из `getStream({ streamId: scopeId })`, `outcome`), вызовы ровно `[getStream]`, отказ — `err`, ссылка `reviewCampaign { campaignId }`;
     - `mentorInvited`: `getUsersByIds({ userIds: [subjectId] })`, пустой ответ — без `name`, отказы обоих чтений — `err`, ссылка;
     - `reviewReceived`: `it.each` `direction → relation`, один `getUsersByIds([authorId])`, без профиля — без `name`, отказ — `err`, ссылка `scopeReviews { streamId: scopeId, page: 0 }`.
   - **Представления, точечно в `open-school-bot.preview.test.ts`:**
     - S07: «💬 Отзывы» жирным; «· Стр. i/N» только при `pages > 1`; шапка адресата один раз на группу; «неизвестно»; у автора-ментора нет « · »;
     - `longSingle`: текст целиком, одно сообщение ≤ 4096 utf16;
     - приглашения: `completed_passed` ≡ `completed_not_passed` у субъекта и ментора, `dropped` ≡ `never_started` у ментора;
     - `noName` ментора — «студент».
   - **Состав:**
     - `open-school-bot.ui-app.test.ts` — корни;
     - `bridge.const.test.ts` — два правила П-26;
     - `legacy-exits.test.ts` — строка `reviewHub` в `MAIN_MENU_SCREENS` (`:71-76`); `toStream` с `streamId` — передача `stream:view-stream:view:<id>`; без данных — не принят; `reviewInput` `sent`/`updated` — не приняты.
   - **E2E `peer-review-notifications.e2e.test.ts`:**
     - `UiChatWorld`:
       - `completeStudent` — Марине и ментору по одной строке (название, тексты по исходу, «Твой подопечный Марина завершил…»), подпись ссылки «Окно отзывов»;
       - нажатие ссылки субъекта — кампания: «О ком расскажешь?», три адресата;
       - ссылка ментора — кампания с одним адресатом;
       - `dropStudent` — тексты «покинул»;
       - мир never_started — тексты (бывшие P6-08/10);
       - повтор судьбы — одна кампания и по одной строке (бывший P6-04);
       - состав потока недоступен — ни кампании, ни строк (P6-05);
       - субъект без профиля — только ментору, «студент» (P6-10/11);
       - потока нет — ничего (P6-12);
       - первая запись `createReview` — адресату одна строка «… Марина, твой студент»; перезапись — по-прежнему одна;
       - направления «твой ментор» и «твой соученик»;
       - нажатие ссылки — S07 с текстом отзыва и подписью автора;
       - автор без профиля — строка без имени;
     - `BridgeWorld`:
       - событие судьбы — в чате субъекта ровно одно сообщение, его кнопка — ссылка беседы (без `:`);
       - `createReview` — адресату ровно одно;
       - нажатие ссылки приглашения открывает кампанию беседы.
   - Red падает по заглушкам и по дублю в `BridgeWorld`, пока старые сторис живы.
3. **Реализация** (`dmg-ui-author`, Sonnet).
   - `scode`, три `ncode`, представления, методы профиля, `review-texts.ts`.
   - Снимки: все примеры, кроме `longSingle` и `fullPage` (их держат CH-01 и точечная проверка), и все примеры уведомлений — в списки `open-school-bot.preview.test.ts:93-151` и `:160-165`. Первый прогон снимков — без `CI`.
4. **Удаление и e2e** (flash) — П-31, П-33 (комментарии), по списку, ничего сверх. Гейт.
5. **Ревью** (`dmg-reviewer`, Opus `high`).
   - Сверка с образцом `courses` и Ф3.
   - Строгие `params` S07 (`uuid`, целое), адрес недоверенный, сервер перепроверяет.
   - `F.sensitive` у `text`, журналирования в новом коде нет.
   - Доступ `listScopeReviews` — `allowAll` по uuid потока (`list-scope-reviews.uc.ts:23`; риск плана): в Ф4 — только отметка. Аудит — в Ф5, вместе с кодом `peer-review:scope-reviews:view:<id>` и `/link`.
6. Один коммит шагов 1–5 после правок ревью. Оркестратор: C-DEBT-45, числа в `summary.md`.

## Было → станет

| Было | Станет | Вид |
|---|---|---|
| Приглашение `🏁 *Отзывы по потоку «…»*` жирным, тело в MarkdownV2 (`invite.story.ts:108-135`) | тот же текст без стилей (уведомление — строка) | код |
| Кнопка «💬 Отзывы», код `peer-review:campaign:list:<id>` в старую кампанию (`invite.story.ts:97-101`), канал `invite` | ссылка «Окно отзывов» на `reviewCampaign` беседы, сообщение `notify` беседы | модель |
| Субъект «забросил»: из приглашения сразу ввод (автопровал S03) | кампания с одной кнопкой (Р-7) | Р-7 |
| «Новый отзыв»: «…Читать: «💬 Отзывы» в карточке потока.» без кнопки (`review-notify.story.ts:74`) | «✍️ У тебя новый отзыв — автор {name}, {роль}.» и ссылка «💬 Отзывы потока» на S07 | Р-5 |
| Автор без профиля — уведомления нет, `warn` (`review-notify.story.ts:47-55`) | уведомление без имени | П-29 |
| Адресат без профиля — `warn` с id | `noPeer` беседы без данных | модель |
| S07: шапка `💬 *Отзывы* — поток «…»` (`scope-reviews.story.ts:122`) | то же, «💬 Отзывы» жирным, « · Стр. i/N» при нескольких страницах | код |
| S07: строка адресата у каждого отзыва (`:188-189`) | шапка адресата один раз на группу страницы | ФР-4 |
| Страницы по лимиту Telegram и кэш диалога (`page-nav.ts:22-28`, `scope-reviews.story.ts:57-58`) | бюджет текста 2800 и ≤ 8 отзывов, каждая страница читается заново | П-24 |
| «‹ Пред / След ›» | «◀️ Пред. / След. ▶️» | как Ф3 |
| «⬅️ Назад к потоку» (`:144`) | «⬅️ К потоку» — выход `toStream` | Р-6 |
| Потока нет — `warn` «Поток не найден» без кнопок (`:63`) | вид отказа беседы «Поток не найден», «Повторить», «В начало» | модель |
| Имена всех отзывов потока одним запросом до нарезки (`:109`) | имена только страницы | упрощение |

## Судьба тестов (TST-08)

**Удаляются в Ф4:**

| Тест | Что защищал | Где покрыто / почему не нужен |
|---|---|---|
| `invite.story.test.ts:143` | по одному приглашению субъекту и ментору | e2e `UiChatWorld` «по одной строке», `BridgeWorld` «ровно одно» |
| `invite.story.test.ts:157,173,188,204` | тексты субъекта по исходу, passed ≡ not_passed | снимки `subjectInvited`, точечная проверка ≡, e2e «completeStudent», «dropStudent», «never_started» |
| `invite.story.test.ts:219,233` | тексты ментора с именем, выбыл | снимки `mentorInvited`, e2e |
| `invite.story.test.ts:247` | кнопка с полным кодом в S03 | `links` в `ncode`-тестах, e2e «нажатие ссылки — кампания» |
| `invite.story.test.ts:260` | один batch-запрос профилей обоих | отменено: два Def, каждый читает своё; вызовы — `ncode`-тесты |
| `invite.story.test.ts:275` | ментор недоступен — только субъекту | e2e «субъект без профиля» (зеркально, механизм `peers` один) |
| `invite.story.test.ts:284` | «студент» без имени | `mentorInvited` `noName`, `ncode` «пустой ответ», e2e P6-10/11 |
| `invite.story.test.ts:307` | поток недоступен — ничего | `ncode` «отказ `getStream` — `err`», e2e P6-12 |
| `invite.story.test.ts:315` | экранирование MarkdownV2 | отменено: строка без разметки, экранирует мессенджер (D-UI-36…) |
| `review-notify.story.test.ts:105,124,136` | роль автора по направлению | `it.each` `relation` в `ncode`, снимки, e2e направлений |
| `review-notify.story.test.ts:151` | один batch автора и адресата | `ncode`: один `getUsersByIds([authorId])`; адресат — `peers` беседы |
| `peer-review-notify.e2e.test.ts:52` | первая запись — уведомление, перезапись — нет | e2e «первая запись / перезапись»; домен `review.ar.test.ts:103`, `create-review.uc.test.ts:126` |
| `peer-review-notify.e2e.test.ts:133` | «твой ментор» и «💬 Отзывы» | e2e направлений; ссылка — e2e «нажатие ссылки — S07» |
| `peer-review-notify.e2e.test.ts:166` | автор не найден — молча | поведение изменено (П-29): e2e «автор без профиля — строка без имени» |
| `peer-review-campaign.e2e.test.ts:86-116` | тексты и коды приглашений в сквозном пути | e2e `UiChatWorld` «completeStudent» |
| `peer-review-campaign.e2e.test.ts:319-329` | текст «покинул» | e2e «dropStudent» |
| `peer-review-campaign.e2e.test.ts:449,474,492,516,544` | идемпотентность, пропуски, never_started | перенесены в новый e2e на `UiChatWorld` (те же сценарии, доставка беседой) |

**Правятся:** `controller.test.ts:5-18` (состав).

**Остаются до Ф6** — старый S07 жив до моста Ф5. Карта для таблицы Ф6:

| Старый тест | Ф6: где покрыто / почему не нужен |
|---|---|
| `scope-reviews.story.test.ts:133,167` (блок, роли) | `scope-reviews.scode.test.ts` (роли), снимок `grouped` |
| `scope-reviews.story.test.ts:199` (один batch имён) | `scode`: один `getUsersByIds` по странице |
| `scope-reviews.story.test.ts:249` («неизвестно») | снимок `unknownNames`, точечная проверка |
| `scope-reviews.story.test.ts:279` («Назад к потоку») | `scode` `toStream`, `legacy-exits.test.ts`, e2e Ф5 |
| `scope-reviews.story.test.ts:292` (пусто) | `scode` «пусто», снимок `empty` |
| `scope-reviews.story.test.ts:309` (потока нет) | `scode` «`NOT_FOUND` — отказ» |
| `scope-reviews.story.test.ts:325,366` (листание целыми, предел) | `scode` раскладка и `page: 99` |
| `review-render.test.ts:29,44` (роли, исход) | `scode` роли, представление S07 |
| `review-render.test.ts:15,63` (дата, карточка S08) | отменено (Р-2) |
| `peer-review-view.e2e.test.ts:154,172` | e2e моста Ф5 |
| `peer-review-view.e2e.test.ts:256` (кэш, правка на месте) | отменено: кэша нет; листание — `scode` |
| `peer-review-view.e2e.test.ts:343` (пусто) | снимок `empty` |
| `peer-review-view.e2e.test.ts:357` (у ментора кнопки нет) | карточка потока `streams`, Ф5 |

## Сохраняемое поведение

- Тексты приглашений субъекту по исходу и ментору (`invite.story.ts:108-130`), запасное «студент» (`:124`), по одному приглашению каждому, без напоминаний (`ui-spec.md:529-553`).
- Поток недоступен — приглашений нет; профиля получателя нет — его приглашение пропущено, второе уходит.
- «Новый отзыв»: роли «твой соученик», «твой студент», «твой ментор» (`review-notify.story.ts:66-73`); только первая запись (домен, П-27).
- S07: группировка по адресатам в порядке UC, роль адресата, роль автора и подпись исхода только у автора-студента (`review-render.ts:26-44`); «неизвестно»; отзыв не рвётся; «💬 Отзывов по потоку пока нет.» (`scope-reviews.story.ts:65`); возврат в карточку потока.
- Повтор события судьбы кампанию не дублирует — ER, без изменений.
- **Тесты состава** (`grep` по всем `*.test.ts`):
  - **Ф4 меняет:**
    - `runners/u7-bot/src/ui/open-school-bot.ui-app.test.ts:19-40` — корни станут `exploreSchool`, `answerInvite`, `browseCourses`, `writeReviews`, `readScopeReviews` (последние два без детей), поправить заголовок теста и шапку `:10-14`;
    - `runners/u7-bot/src/bridge/bridge.const.test.ts:31-47` — правило П-26;
    - `runners/u7-bot/src/bridge/legacy-exits.test.ts:71-76` и новые случаи;
    - `runners/u7-bot/src/ui/open-school-bot.preview.test.ts:93-151,160-165` — списки снимков;
    - `runners/u7-bot/src/controllers/peer-review/controller.test.ts:5-18`.
  - **Затронет, должны остаться зелёными:**
    - `runners/u7-bot/src/ui/open-school-bot-views.test.ts:14-26` (CH-01 по `ofSet`, новые примеры попадают сами);
    - `scripts/arch-check.test.ts` (правила по `OpenSchoolBotUiAppDef` — теперь с модулем);
    - `scripts/ui-file-names.test.ts` (NM-01);
    - `runners/u7-bot/tests/e2e/peer-review-hub.e2e.test.ts:292-307` (`peer-review:invite:foo` и без сторис — «Неизвестная команда», `legacy-ui/bot/bot-controller.ts:143-151`).
  - **Не ломаются:**
    - `scripts/open-school.graph.test.ts:46-89` (узлы `school`);
    - `platform/domain/src/peer-review/peer-review.module.test.ts`;
    - `open-school-bot-story.test.ts`;
    - `questionnaire`: свой `InviteStory` (`controllers/questionnaire/stories/invite.story.ts:39`, `inventory.test.ts:152-200`, `invite.story.dmg.test.ts`) не трогаем.

## Открытые вопросы

Стратегических нет. Тактика решена в П-22…П-33. Переиграть дёшево: представления, константы кода экрана, одна константа моста; без данных и выкатки.

## Критерии приёмки

1. Сценарии шага 2 зелёные: `scode`, `ncode`, точечные проверки представлений, состав, e2e. Снимки — по шагу 3. CH-01 зелёный, включая `longSingle` и `fullPage`.
2. E2E: приглашения и «новый отзыв» — ровно одно сообщение (`BridgeWorld`); перезапись — без уведомления; ссылки открывают `reviewCampaign` и `scopeReviews`.
3. `grep -rn "InviteStory\|ReviewNotifyStory" runners/u7-bot/src/controllers/peer-review runners/u7-bot/tests` пуст; `grep -rn "ReviewNotifyStory\|review-notify" --include=*.ts .` (без `node_modules`) пуст. `InviteStory` модуля `questionnaire` остаётся.
4. Модуль `peer-review` — в `OpenSchoolBotUiAppDef`, `OpenSchoolBotCodes.of`, `OpenSchoolBotViews.of`. `arch:check` — 0 нарушений (UI-07, UI-18, UI-36, UI-11/12).
5. В новом коде нет `legacy-ui`, `MdText`, `init(resolve)`, полей с `!:`, `AsyncLocalStorage`, `TODO:`, журналирования (`grep "console\.\|logger"` пуст). `text` S07 — `F.sensitive`. `.snap` — только вымышленные тексты примеров.
6. `bun run check`, `arch:check`, `dmg:check`, `graph` зелёные.
   - Прирост графа объяснён: сторис, экран, 3 уведомления; рёбра `includes`, `reads` и чтения уведомлений, события, `links`; включение сторис и уведомлений в приложение. Относительно 255/366.
   - Прирост тестов объяснён: новые тесты и снимки минус таблица TST-08. Относительно 3832 и 61 снимка.
7. C-DEBT-45 без `peer-review/stories/invite.story`; комментарии домена П-33.
8. «Было → станет» и таблица TST-08 — в брифе; в `summary.md` — ссылка и строки удалённых тестов (Ф7).

## Правила

- `dmg-ui`: UI-01, UI-03, UI-04, UI-06, UI-07, UI-11, UI-12, UI-13, UI-14, UI-18, UI-19, UI-20, UI-23, UI-25, UI-26, UI-28…UI-34, UI-36, UI-37, CH-01, NM-01.
- `dmg-core`: ARC-12, ARC-13, CODE-04, ERR-07, TST-03, TST-08, TST-09.
- Решения: D-UI-23, D-UI-24, D-UI-50, D-UI-51, D-UI-56, D-UI-58, D-UI-90, D-UI-96, D-UI-100, D-UI-108; D-OS-7, D-OS-8; C-DEBT-45, C-DEBT-58 (мост); C-DEBT-62 (`review-campaign.events.ts` не трогать).

## Расхождения spec и плана с кодом

1. **Приёмка плана Ф4 — `grep "InviteStory|ReviewNotifyStory"` пуст.** Есть свой `InviteStory` у `questionnaire` (`controllers/questionnaire/stories/invite.story.ts:39`, `controller.ts:13`), и `AnswerInviteStoryDef` совпадает по подстроке. Сузить до `controllers/peer-review` и `tests` (критерий 3).
2. **План Ф5: «выходы «К потоку» и главное меню — `LEGACY_EXIT_CODES`».** Нужно в Ф4: `bridge.const.test.ts:31-47` краснеет, как только сторис входят в приложение. Плюс признак выходов беседы для `sent`/`updated` (П-26).
3. **План Ф4 удаляет только две сторис и `peer-review-notify.e2e`.** От приглашений зависят 7 тестов `peer-review-campaign.e2e.test.ts` (`:86-137`, `:319-336`, `:449-574`): правка и перенос — П-31.
4. **ФР-5 «получатель без Telegram».** `telegramId` обязателен (`user.state.ts:45-50`), «без Telegram» — это без профиля; пропуск делает `peers` беседы (П-29).
5. **Р-5 «новый отзыв → отзывы потока».** У старого уведомления кнопки не было (`review-notify.story.ts:74`), текст меняется.
6. **Видимость `listScopeReviews`.** Уже `visible: true` (`list-scope-reviews.uc.ts:22`), потребитель — `schoolReviews` (`school-reviews.screen.ts:69`). Правки домена нет.
7. **Подпись кнопки-ссылки задаёт `label` экрана-цели** (`conversation-replies.ts:85-92`), не уведомление: «💬 Отзывы» → «Окно отзывов».

## Риски и заметки для следующих брифов

- **Ф5.**
  - **Текст не тому адресату.** У старой сессии висит ввод старой кампании (`dialog.input`), человек открывает приглашение ссылкой и пишет на `reviewInput` беседы. Якорь `hold` при вводе не ставится (`bot-dispatcher.ts:83-87`), текст идёт старому (`update-routes.ts:51`) и сохранится отзывом другому адресату. Решить в брифе Ф5 (снять старый ввод при входе в беседу или вести текст по живому экрану беседы) и закрыть e2e. Пока Ф4 не выкатывается отдельно, живого риска нет.
  - Код `peer-review:scope-reviews:view:<id>` → `ScopeReviewsScreenDef.at({ streamId, page: 0 })`; `Routes.peerReview` — в константы моста (Р-11). Переписанный в Ф4 `peer-review-campaign.e2e` идёт старым транспортом без моста и до Ф6 не ломается.
  - Аудит: `listScopeReviews` — `allowAll` по uuid потока, `/link` на S07 даёт отзывы любому, у кого код. Это поведение сейчас («видны всем»), отметка аудита.
  - E2E: «К потоку» возвращает в карточку старого механизма (порт — Ф4).
- **Ф6.**
  - `dmg-data-keeper`: уведомления создают снимки `data/conversations/` у людей, ещё не бывших в беседе, — рост числа файлов.
  - Таблица TST-08 по карте выше; `review-render.ts` уходит вместе со старым S07.
- **Дубль вне границ:**
  - `frontend/school/chat/src/explore-school/school-reviews.view.ts:11-16` копирует подписи исходов; после Ф4 копия есть и в `peer-review` (`review-texts.ts`). Модуль `school` вне области трека — решение оркестратора (T-DEBT-15).
  - `platform/ui/src/school/explore-school/school-reviews.screen.ts:35` — `text` без `F.sensitive`.
  - `ReadStub` — копия `courses-invites.test-kit.ts:53-73` (П-32) — идея в `dmg-ui` `discussion.md`: подставной порт чтения уведомления во входе `dmg-ui/testing`.
- **Длинные имена и названия.** Ограничений длины нет (`user.state.ts:29-35`). CH-01 проверяет только примеры, остальное режет страж мессенджера во время работы (как Ф3).
- **`ui-spec.md:5-9`** называет сторис `review-notify` — неверно с Ф4, файл удаляется в Ф6.

## Навигация (пробелы гайдов `dmg-ui`)

- Подпись кнопки-ссылки уведомления = `label` экрана-цели — только `rules.md:123` (CH-01) и `packages/chat-ui/src/conversation/conversation-replies.ts:85-92`. В гайде уведомлений этого нет.
- Представление уведомления возвращает строку без стилей — `packages/chat-ui/src/view/view.types.ts:91-93`.
- Пропуск получателя без собеседника — `packages/chat-ui/src/conversation/conversations.ts:141-145`. В гайде не описан.
- Любой выход сторис сначала предлагается порту `exits`, потом `after` — `packages/chat-ui/src/conversation/conversation-outcomes.ts:177-185`, `exit-handoff.ts:28-45`.
- Подставного порта чтения для тестов `NotificationCode` в `dmg-ui/testing` нет (`packages/core/testing/index.ts`, `fixtures.ts`).
