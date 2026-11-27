# Бриф: Ф3 «Описание и код — сторис `writeReviews`»

Трек — [spec.md](../spec.md) (ФР-1–ФР-3, ФР-9, Р-6, Р-7, Р-10), [plan.md](../plan.md) «Фаза 3». Режим — «Стандарт»: первый экран `dmg-ui` с вводом текста, он станет образцом для `streams`, `learning`, `mentor`. Черновик — `dmg-tech-lead` (Opus), 2026-11-27. Сверено чтением с u7-school `a769b3f`, `dmg-ui` `v0.11.0`, образцом `courses` Ф3 (`4dc276033`, бриф `slices/f3-wishes.md` в истории git) и старыми `campaign.story.ts`, `my-reviews.story.ts`, `campaign-profiles.ts`, `ui-spec.md` S02–S06.

Экраны Ф3 из бота недостижимы. Сторис попадает в набор `openSchoolUi`, а в `OpenSchoolBotUiAppDef` её нет, как у `courses` Ф3 (`4dc276033`: модуль только в `ofSet`). В приложение она войдёт в Ф4, вместе со ссылкой приглашения на экран кампании (UI-07, П-13).

## Границы

- **Домен (шаг 0).**
  - `visible: true` у четырёх UC: `review-campaign/uc/get-my-campaigns.uc.ts:46`, `review-campaign/uc/get-campaign-recipients.uc.ts:24`, `review/uc/get-my-review.uc.ts:15`, `review/uc/create-review.uc.ts:26` (строка после `callers`).
  - `contract.ts` — экспорт схем (П-10).
  - Тесты домена не меняются: `visible` в тестах никто не закрепляет (П-4 брифа Ф1–Ф2; `grep visible` по `*.test.ts` находит только синтетический `scripts/graph-diff.test.ts:17,42,218`).
- **Описание.**
  - Новое: `platform/ui/src/peer-review/**`.
  - `platform/ui/src/index.ts` — маркер `// gen:exports` и реэкспорт экранов.
  - `platform/ui/src/open-school-ui.set.ts:12` — `modules`.
  - `platform/ui/package.json` — зависимость `dmg-core` (нужна для `F.sensitive`/`F.uuid`, сейчас её нет — `platform/ui/package.json:14-18`; ARC-14).
- **Код и канал.** Новые пакеты `frontend/peer-review/logic` (`@u7-scl/fe-peer-review`) и `frontend/peer-review/chat` (`@u7-scl/fe-peer-review-chat`). `package.json` и `tsconfig.json` — по образцу `frontend/courses/*`; `scripts` и зависимости — по импортам ([naming.md](../../../architecture/naming.md), «Фронт»).
- **Оболочка.**
  - `runners/u7-bot/src/ui/open-school-bot-codes.ts:20-24`: `peerReviewCodes()` — только в `ofSet`, не в `modules()`.
  - `open-school-bot-views.ts:17-23`: `peerReviewChatViews` — только в `ofSet`.
  - `open-school-bot.preview.test.ts` — новые случаи и точечные проверки; `__snapshots__/open-school-bot.preview.test.ts.snap`.
  - `runners/u7-bot/package.json` (дописывает генератор), `bun.lock`.
- **Не трогать:**
  - `OpenSchoolBotUiAppDef` (`open-school-bot.ui-app.ts:17-28`), `OpenSchoolBotCodes.of` и `OpenSchoolBotViews.of`;
  - `runners/u7-bot/src/bridge/**`;
  - `controllers/**`: старый `PeerReviewController` живёт до Ф6, его тесты остаются зелёными;
  - `legacy-ui/**`, модуль `school`;
  - Policy, `callers`, ошибки UC; `data/`; пакеты `dmg-core` и `dmg-ui`.

## Решения брифа

- **П-9. Состав — одна сторис `writeReviews`, четыре экрана.** Экраны: хаб `reviewHub` (S02), кампания `reviewCampaign` (S03), ввод `reviewInput` (S04 и S05 — один экран, Р-6), справка `reviewGuide`.
  - Почему одна сторис: по признакам [controller-to-dmg-ui.md](../../../architecture/ui/controller-to-dmg-ui.md) §2 у справки и кампании нет своего исхода и доступа, цель одна, вход один. Входы снаружи (меню моста, приглашение, старые коды) — адреса экранов той же сторис (Ф4, Ф5).
  - `callers: ['user']` (UI-01 по всем UC экранов), `start` — хаб, `leads` нет.
  - Исходы: `sent` и `updated` (выходы экрана ввода, `after` по умолчанию `back`), `mainMenu` (выход хаба; приёмник появится в Ф5).
  - Имя модуля — `peer-review`: генератор пишет `name` равным имени папки (`node_modules/dmg-ui/packages/gen/src/ui-module-sources.ts:56`). Id узлов — `openSchoolUi/peer-review/<экран>`.
- **П-10. Домен: `visible` и схемы.**
  - `visible: true` у `getMyCampaigns`, `getCampaignRecipients`, `getMyReview`, `createReview` — в одном коммите с экранами (П-4, UI-11/UI-12). `getStream` и `getUsersByIds` уже видимы (`stream/stream/uc/get-stream.uc.ts:21`, `user/user/uc/get-users-by-ids.uc.ts:22`). `listMyReviews` остаётся невидимым (Р-2).
  - `contract.ts` дополнительно экспортирует `StudentOutcomeSchema`, `CampaignAuthorRoleSchema`, `CampaignContextSchema` и их типы из `shared/campaign-fields.ts:11-31`. Комментарий: «Кто: описание UI отзывов. Зачем: схемы данных экранов».
  - Почему: сейчас контракт отдаёт только тип `StudentOutcome` (`contract.ts:54`), а схемам данных экранов нужны все три picklist. Копировать список с `satisfies`, как `school-reviews.screen.ts:10-22`, — второй источник. Прецедент экспорта схем — `questionnaire/contract.ts:17,22`. Правка дополняющая, чужих вызывающих не меняет.
  - `campaign-fields.ts` не правится. Если правится — заменить `ФР-1` в `:5` (C-DEBT-62).
- **П-11. Хаб — страницы фиксированного размера.**
  - `params: { page }` — целое ≥ 0, обязательное, как `schoolReviews` (`school-reviews.screen.ts:60-67`).
  - Размер страницы — константа кода `ReviewHubScreenCode.PAGE_SIZE = 5` (~400 знаков на карточку, «дозированность» `docs/ux.md` §2). Номер страницы за концом — последняя страница, фактическая кладётся в `data.page`. Нумерация карточек сквозная.
  - `prev`/`next` («◀️ Пред.»/«След. ▶️») — свой адрес `page ± 1`, без `to`, как `school-reviews.scode.ts:38-45`; скрыты на краях.
  - Чтения — только для карточек страницы: названия потоков (`getStream` на каждый различный `scopeId`), имена субъектов менторских карточек (`getUsersByIds` одним запросом).
  - `mainMenu` — действие и выход.
  - Старое листание по бюджету символов и кэш страниц на эпоху диалога (`my-reviews.story.ts:137-205`) не переносятся: в `dmg-ui` кэша диалога нет, экран читает по адресу.
- **П-12. Единственный адресат из хаба — сразу ввод.**
  - Действие строки `open` (`row: { list: 'cards', key: 'campaignId', label: 'label' }`, `to: [ReviewCampaign, ReviewInput]`). В `done` выбор по карточке из `data`: есть `recipientId` — `ReviewInputScreenDef.at({ campaignId, recipientId })`, иначе `ReviewCampaignScreenDef.at({ campaignId })`.
  - В `MyCampaignCard` адресата нет (`get-my-campaigns.uc.ts:14-30`). Поэтому `load` хаба читает `getCampaignRecipients` для карточек страницы с `progress.total === 1` и кладёт `recipients[0].userId`.
  - Отвергнуто: перенаправление из `load` кампании (в `dmg-ui` его нет, Р-7); поле адресата в контракте (правка домена ради одного нажатия).
  - Из кампании, открытой по ссылке, при одном адресате — экран с одной кнопкой (Р-7).
- **П-13. Возврат — путём беседы; «↩️ Мои отзывы» — когда пути нет.**
  - Страница возврата в адреса кампании и ввода не идёт: старый `p<n>` в кодах (`campaign.story.ts:458-474`) отменён. Возврат на ту же страницу хаба и к родителю после сохранения даёт путь беседы: автокнопка «Назад» (D-UI-108) и исход `back` с перечитыванием (D-UI-53, D-UI-96).
  - У кампании и ввода есть действие `hub` («↩️ Мои отзывы», `to: [ReviewHub]`, `page: 0`), доступно всегда. Представление показывает его, только если среди вариантов `ViewKit.options` нет `back` (`view-kit.ts:13-20`: «Назад» в вариантах есть, когда путь не пуст). Вход по ссылке приглашения (Ф4) и по коду моста (Ф5) открывает кампанию с пустым путём — без этой кнопки был бы тупик (`docs/ux.md` §6). Через `hub` от ссылки уведомления достижим и весь граф сторис (UI-07 в Ф4).
  - Код экрана пути не знает, поэтому правило живёт в представлении. Это вариант без образца; переиграть — обе кнопки всегда.
- **П-14. Ввод — основное действие `write`.**
  - `primary: 'write'` (UI-16), `uc: CreateReviewUcDef`. `command` собирает вход: `({ params, input }) => ({ campaignId: params.campaignId, recipientId: params.recipientId, text: input.text })` (вывод «а» спайка).
  - Поле `text` — по П-7: `F.sensitive(v.pipe(v.string(), v.minLength(MIN, 'Отзыв — от 10 символов. Напиши чуть подробнее.'), v.maxLength(MAX, 'Спасибо за развёрнутость, но лимит — 3500 символов. Пожалуйста, сократи отзыв.'), v.title('Отзыв'), fieldHint(<короткий hint, Р-7>), v.description('Текст отзыва')))`. Числа подставляются из констант контракта (`REVIEW_TEXT_*`), `examples` нет (UI-26).
  - `done`: перезапись (в `data` есть текущий текст) — выход `updated`, иначе `sent`. Заметка выхода — подпись и описание выхода (`conversation-replies.ts:139-150`), затем родитель со свежими данными.
  - Тексты выходов — для человека, без имени: `sent` — «✅ Отзыв отправлен» и «Его увидят адресат и участники потока.»; `updated` — «✏️ Отзыв обновлён» и «Новый текст заменил прежний.».
  - `catches`: `REVIEW_WINDOW_CLOSED`, `REVIEW_RECIPIENT_NOT_ALLOWED`, `REVIEW_CAMPAIGN_NOT_FOUND` (все есть у `createReview`, `create-review.uc.ts:40-44`; UI-15). `caught` — свой адрес: перечитывание покажет закрытое или недоступное состояние. Текст `caught` у перехода не показывается (`action-run.ts:118-119`). Прочие отказы, например `ACCESS_DENIED`, — вид отказа беседы.
- **П-15. Состояния и порядок чтений (адрес недоверенный).**
  - У кампании и ввода `data.status`: `open`, `closed` (`daysLeft === 0`, `review-campaign.ar.ts:198-205`), `missing` (кампании нет). У ввода есть ещё `noRecipient` — адресата нет в списке.
  - Первым читается `getCampaignRecipients`. `REVIEW_CAMPAIGN_NOT_FOUND` и `ACCESS_DENIED` (чужая кампания по чужому `/link`) дают один и тот же `missing`, без чтения имён и заголовка: факт существования кампании не раскрывается. Затем `getMyCampaigns` — карточка кампании (`scopeId`, `subjectId`, прогресс). Живой кампании нет при `daysLeft > 0` — тоже `missing`. Затем `getStream` и `getUsersByIds`.
  - **Уточнение после ревью.** `getMyCampaigns` отдаёт только живые окна (`backend/peer-review/src/review-campaign/uc/get-my-campaigns.uc.ts:44-47`, `findActive*`), поэтому `closed` и `noRecipient` — `{ status }` без данных: названия потока для закрытого окна взять неоткуда (старый код показывал то же, `campaign.story.ts:132`). Примеры, тесты и представления — без данных у этих состояний.
  - **Гонка принята.** Окно истекло между чтением адресатов и «моих» — человек видит `missing` вместо `closed`; окно — миллисекунды.
  - `getMyReview` читается только при `hasMyReview`. `found: false` — обычный ввод (`campaign.story.ts:295-302`).
  - Доступность `write`: `open` — доступно; `closed` — `Availability.disabled('⌛ Возможность написать отзыв уже закрыта.')` (текст, набранный в беседе, получает эту заметку, `conversation-input.ts:87-91`); `missing` и `noRecipient` — скрыто. `guide` — только при `open`.
  - Общая сборка данных окна для кампании и ввода — один класс в `frontend/peer-review/logic/src/write-reviews/` над уже прочитанными выходами UC, без порта чтения (D-OS-8: второй потребитель в этой же фазе). Чтения каждый `scode` делает сам.
- **П-16. Справка — экран `reviewGuide`.** `params: v.strictObject({})`, `reads: []`, `data: v.object({})`, действий нет, возврат — «Назад» беседы. Текст — `HOW_TO_REVIEW` (`campaign.story.ts:517-553`) в `TextBuilder`, заголовки разделов жирным. Последняя строка «Экран ввода остаётся активным…» меняется на «Вернуться к отзыву — «Назад».». У справки — действие `hub` по правилу П-13 (вход по `/link` с пустым путём), строка про «Назад» — только при пути (правка ревью). На вводе — действие `guide` («❔ Как писать отзыв», `to: [ReviewGuide]`) и короткий `fieldHint` поля (Р-7).
- **П-17. Тексты профилей — в канале.**
  - `campaign-profiles.ts` становится классом `CampaignProfiles` в `frontend/peer-review/chat/src/shared/campaign-profiles.ts`; интерфейс профиля — в `campaign-profiles.types.ts`; профиль `stream_fate` переносит тексты `campaign-profiles.ts:50-167` на `TextBuilder` (жирное, `code` для префиксов секций).
  - Реестр — исчерпывающая запись по `CampaignContext`. Запасного профиля нет: `data` проверена схемой с единственным значением (мёртвых веток нет).
  - Подписи строк: `load` кладёт в `label` нейтральную подпись (`«{no}. {title}»`, у адресата — `«{name}»`). Представление переподписывает варианты `kind: 'row'` текстами профиля: ✅, «N. Поток «…»» / «N. Отзыв об {Имя}», «Ментор — Имя» / «Одногруппник — …» / «Студент — …». Так тексты не уходят в код модуля.
  - Запасные имена — в представлении («студент», «студенте»), как `campaign-profiles.ts:59-62`.
- **П-18. CH-01 перезаписи — усечение по Р-7.** Представление ввода режет цитату текущего текста `TextTrimmer` (`dmg-ui/chat-ui`, `text-trimmer.ts:14-35`) до `QUOTE_MAX = 3000` в единице `kit.capabilities.textWithOptions.unit`. Остальная часть сообщения (заголовок, «✏️ Ты уже писал(а) о {Имя}:», «Отправь новый текст — он заменит текущий.», принципы `campaign.story.ts:510`) занимает около 400 знаков плюс название и имя — в 4096 (`telegram.const.ts:14-15`) укладывается с запасом. Строка «Или нажми «Назад».» (`campaign.story.ts:312`) убирается: «Назад» есть не всегда. Два сообщения (D-UI-50) отвергнуты: стена текста при каждом показе, Р-7 решён. Переиграть дёшево — представление.
- **П-19. Кнопку основного действия «Написать» представление ввода скрывает.** Текст набирают сразу (`conversation-input.ts:92-99`). Нажатие кнопки открыло бы вопрос без кнопок и погасило бы экран (находка б3) — лишняя ловушка до П-6 (Ф5). Отключённое `write` в `closed` тоже не показывается. Переиграть — представление.
- **П-20. Чувствительность.** `currentText` в `data` ввода — `F.sensitive`. Тексты в примерах и `.snap` вымышленные. В `scode` и представлениях нет журналирования. Тексты отказа поля не повторяют введённое (П-7).
- **П-21. Тесты и сборки.**
  - Свой набор `PeerReviewTestSet` из одного модуля — как `CoursesTestSet` (`frontend/courses/logic/src/courses-test-set.test-kit.ts`).
  - Данные — `peer-review-campaigns.test-kit.ts`: карточки, адресаты, ответы `getMyCampaigns`/`getCampaignRecipients`/`getMyReview`/`getStream`/`getUsersByIds` через `kit.ucs.answer`.
  - Реестр кода — функция `peerReviewCodes()` (данных сборки нет).
  - Всё — один коммит: пустой модуль граф не пропускает (UI-37/ARC-13, урок `courses` Ф1), `visible` без экрана нарушает UI-11.

## Состав сторис `writeReviews`

| Экран | `params` | `reads` | Действия → цель | UC действия |
|---|---|---|---|---|
| `reviewHub` (S02, `start`) | `{ page }` | `getMyCampaigns`, `getCampaignRecipients` (П-12), `getStream`, `getUsersByIds` | `open` (строка `cards`) → `reviewCampaign` или `reviewInput`; `prev`/`next` → свой адрес; `mainMenu` → выход `mainMenu` | — |
| `reviewCampaign` (S03) | `{ campaignId }` | `getCampaignRecipients`, `getMyCampaigns`, `getStream`, `getUsersByIds` | `open` (строка `campaign.recipients`, ключ `userId`) → `reviewInput`; `hub` → `reviewHub` `{page:0}` | — |
| `reviewInput` (S04/S05) | `{ campaignId, recipientId }` | `getCampaignRecipients`, `getMyCampaigns`, `getMyReview`, `getStream`, `getUsersByIds` | `write` (`primary`, поле `text`) → выход `sent` или `updated`, `caught` → свой адрес; `guide` → `reviewGuide`; `hub` → `reviewHub` | `createReview` |
| `reviewGuide` | `{}` | — | — («Назад» беседы) | — |

Данные:
- Хаб: `page`, `pages`, `cards[]` — `campaignId`, `no`, `label`, `title`, `context`, `myRole`, `subjectOutcome`, `subjectName?`, `done`, `total`, `daysLeft`, `reviewed`, `recipientId?`.
- Кампания: `status` + `campaign?` — `title`, `context`, `myRole`, `subjectOutcome`, `subjectName?`, `done`, `total`, `daysLeft`, `recipients[]`: `userId`, `label`, `name?`, `role` (`mentor` при `userId === mentorId`, `campaign.story.ts:490-495`), `hasMyReview`.
- Ввод: `status` + `review?` — `title`, `context`, `myRole`, `recipientRole`, `name?`, `subjectOutcome`, `currentText?` (sensitive).

Строгие `params` (UI-19), `description` у полей (UI-14), `hint` у сторис, экранов и действий (D-UI-100, UI-13).

Примеры экранов (CH-01, снимки):
- хаб: `empty`, `student`, `mixed` (студент: dropped, never_started; ментор: завершил, выбыл; одна карточка с ✅), `paged` (2/2);
- кампания: `student` (ментор и два одногруппника, один с ✅), `dropped` (один адресат-ментор), `closed`, `missing`;
- ввод: `toPeer`, `toMentorCompleted`, `toMentorDropped`, `toMentorNeverStarted`, `mentorToStudent`, `rewrite`, `rewriteLong` (текущий текст ровно `REVIEW_TEXT_MAX_LENGTH`, вымышленный, `repeat` и `slice`; имя ~40, название ~80), `closed`, `missing`, `noRecipient`;
- справка: `default`.

## Шаги

0. **Домен** (`dmg-domain-author`, Opus — Р-3): П-10. Отдельно не коммитится.
1. **Каркас и Def** (`dmg-ui-author`, Sonnet).
   - Генератор: `bun run gen ui-module peer-review runners/u7-bot` (dry-run, сверка), затем `--write`. Сразу за ним, без коммита и `arch:check` между ними: `gen story peer-review write-reviews review-hub --write`, `gen screen peer-review write-reviews review-campaign --write`, `… review-input --write`, `… review-guide --write`, `bun install`.
   - Руками: исход-заглушка `done` шаблона сторис меняется на П-9; модуль в `modules` набора; реестры — только в `ofSet` оболочки; `package.json` пакетов — по образцу `frontend/courses/*`; `dmg-core` — в `platform/ui/package.json`.
   - Def, тексты, примеры — по «Составу». `arch:check` без нарушений. Код и представления остаются заглушками.
2. **Red** (`dmg-test-designer`, Sonnet `high`). `RuntimeKit` — образец `course-wish.scode.test.ts`, `school-reviews.scode.test.ts`. Сценарии:
   - **хаб:**
     - нет кампаний — `cards` пусто, доступно только `mainMenu`;
     - карточка студента — поля, заголовок из `getStream`;
     - менторская — `subjectName` из `getUsersByIds`;
     - `reviewed` при `done === total > 0`;
     - 7 карточек: стр. 0 — пять (`no` 1–5), `prev` скрыт; стр. 1 — две (`no` 6–7), `next` скрыт; `page: 9` — стр. 1;
     - `getStream` — только по `scopeId` страницы;
     - `getCampaignRecipients` — только для карточек с `total === 1`, их `recipientId`;
     - `open` — к `reviewCampaign` при `total > 1`, к `reviewInput` при одном адресате;
     - `prev`/`next` — `page ± 1`; `mainMenu` — выход;
     - отказ `getMyCampaigns` — `refused`;
   - **кампания:**
     - адресаты с ролью, ✅ и именами; автор-ментор;
     - один адресат — одна строка, без перехода;
     - `NOT_FOUND` и `ACCESS_DENIED` — `missing`, `getUsersByIds` не вызван, доступно только `hub`;
     - `daysLeft 0` — `closed`, строк нет;
     - `open` — `reviewInput` с `userId` строки; `hub` — `reviewHub` `{page:0}`;
   - **ввод:**
     - новый отзыв — `getMyReview` не вызван;
     - перезапись — `currentText`; `hasMyReview` при `found: false` — обычный ввод;
     - адресата нет в списке — `noRecipient`; `NOT_FOUND`/`ACCESS_DENIED` — `missing`;
     - `daysLeft 0` — `closed`: `write` отключён с текстом, `guide` скрыт;
     - `write` — `createReview` с `campaignId`/`recipientId` из `params` и `text` из входа; исход `sent` (новый) и `updated` (перезапись);
     - `it.each` 9 и 3501 — `rejected` с текстом своей схемы, UC не вызван; 10 и 3500 — вызван; длины — из констант контракта;
     - `WINDOW_CLOSED` и `RECIPIENT_NOT_ALLOWED` — свой адрес (перечитывание);
     - `recipientRole` — `mentor` при `recipientId === mentorId`;
     - `guide` и `hub` — свои адреса;
   - **справка:** открывается, действий нет (пара `scode.test` по NM-01);
   - **представления, точечно в `open-school-bot.preview.test.ts`:**
     - `rewriteLong` (`composed(…, true)`): одно сообщение ≤ 4096 utf16, цитата кончается «…», хвост «Отправь новый текст» на месте, заголовок жирный;
     - «↩️ Мои отзывы» есть при `composed(…, false)` и нет при `true` (кампания, ввод `missing`);
     - у ввода нет варианта `write`;
     - подписи строк: ✅ у `reviewed`/`hasMyReview`, «N. Отзыв об {Имя}» у ментора, «Ментор — …».
   - Отчёт — список сценариев; red должен падать по заглушкам `load` и представлений.
3. **Реализация** (`dmg-ui-author`, Sonnet): `scode`, класс П-15, представления, `CampaignProfiles`. Случаи снимков в `open-school-bot.preview.test.ts:85-128` — все примеры, кроме `rewriteLong`: его держат CH-01 и точечная проверка. Первый прогон снимков — без `CI`. Гейт.
4. **Ревью** (`dmg-reviewer`, Opus `high`) — эталон экрана с вводом. **Аудит** (`dmg-security-auditor`, Opus):
   - `params` — `uuid` и целое, адрес недоверенный, порядок чтений П-15, `ACCESS_DENIED` ≡ `missing`;
   - сервер перепроверяет всё (D-UI-29), на доступность код не полагается;
   - `F.sensitive` поля и данных, нет `examples`, отказ не повторяет ввод;
   - журналирования в новом коде нет; `.snap` — только вымышленные тексты;
   - маскирование входа `createReview` в журнале операций — уже есть, `runners/assembly/tests/u7-app.oplog.test.ts:225-258`;
   - снимок беседы — см. «Расхождения», п. 1.
5. Один коммит шагов 0–4 после правок ревью и аудита.

## Было → станет

| Было | Станет | Вид |
|---|---|---|
| Листание хаба по бюджету символов, кэш страниц (`my-reviews.story.ts:137-205`), «‹ Пред / След ›» | 5 карточек на страницу, каждая страница читается заново, «◀️ Пред. / След. ▶️» | упрощение |
| «📥 Отзывы мне» в хабе и заглушке (`my-reviews.story.ts:218-223,277-282`) | нет (Р-2) | Р-2 |
| Один адресат: S03 перенаправляет на ввод (`campaign.story.ts:186-189`) | из хаба — переход действия сразу на ввод; по ссылке — S03 с одной кнопкой | Р-7 |
| Страница возврата `p<n>` в кодах кнопок | путь беседы: «Назад», `back` после сохранения | модель |
| «↩️ Мои отзывы» на S03, S04, S05 всегда | «Назад» беседы при пути; «↩️ Мои отзывы» — только без пути (П-13) | компоновка |
| «Или нажми «Назад».» в тексте перезаписи | убрано | текст |
| Справка — сообщение без кнопок, ввод активен | экран справки с «Назад»; короткая подсказка поля | Р-7 |
| Короткий или длинный текст — предупреждение, экран жив | заметка схемы и вопрос поля новым сообщением без кнопок, прежнее сообщение экрана гаснет (б3); введённое не повторяется | модель (D-UI-47) |
| После сохранения — «✅ Отзыв о {Имя} сохранён.» / «✏️ … обновлён.», финализация «…отзыв о {Имя} отправлен», родитель новым сообщением | заметка выхода «✅ Отзыв отправлен» / «✏️ Отзыв обновлён» без имени и родитель со свежими ✅ и метриками; прежнее сообщение уходит с последним содержимым (D-UI-51) | Р-7 |
| Окно закрылось при вводе — «⌛ Окно закрылось — отзыв о {Имя} не отправлен» и заглушка (`campaign.story.ts:122-136`) | перехват, перечитывание, вид «⌛ Возможность написать отзыв уже закрыта.» | упрощение |
| Текущий текст перезаписи целиком (мог не влезть в 4096) | цитата до 3000 знаков с «…» (полный — S07, Ф4) | Р-7 |
| Прочие отказы домена — реплика `ucErrorNotify` | вид отказа беседы («Повторить», «В начало») | модель |
| Тексты в MarkdownV2 (`md`, `\\.`) | `TextBuilder`, без `MdText` | код |

## Судьба тестов (TST-08)

В Ф3 ничего не удаляется: старый контроллер живёт до Ф6 (критерий 1 spec), его тесты зелёные. Карта для таблицы Ф6 («где покрыто»):

| Старый тест | Ф6: где покрыто / почему не нужен |
|---|---|
| `my-reviews.story.test.ts:67-101` (кнопка меню) | мост Ф5 |
| `my-reviews.story.test.ts:225-298,314,365` (тексты пар, нумерация, ✅, запасное имя) | `review-hub.scode.test.ts` и снимки хаба |
| `my-reviews.story.test.ts:335` (пусто) | хаб, `empty` |
| `my-reviews.story.test.ts:346,354` («Отзывы мне») | отменено (Р-2) |
| `my-reviews.story.test.ts:426,445,483` (страницы) | листание хаба, CH-01 |
| `my-reviews.story.test.ts:470` (кэш) | отменено: кэша нет |
| `campaign.story.test.ts:155-246` (S03, `NOT_FOUND`) | `review-campaign.scode.test.ts` и снимки |
| `campaign.story.test.ts:269,294` (один адресат) | хаб, `open` (П-12) |
| `campaign.story.test.ts:324-499` (подсказки пар) | снимки ввода |
| `campaign.story.test.ts:357` («Назад») | путь беседы (TST-09), e2e Ф5 |
| `campaign.story.test.ts:407` (справка) | экран справки |
| `campaign.story.test.ts:523,553` (пределы) | `it.each` ввода |
| `campaign.story.test.ts:582,641` (сохранение) | исходы `sent`/`updated`; ✅ у родителя — e2e Ф5 |
| `campaign.story.test.ts:670` (ошибка) | вид отказа (TST-09) |
| `campaign.story.test.ts:696` (окно закрыто) | перехват `WINDOW_CLOSED` |
| `campaign.story.test.ts:726-804` (перезапись) | ввод, `rewrite` |
| `campaign.story.test.ts:821-890` (`p<n>`) | отменено (путь беседы); возврат на ту же страницу — e2e Ф5 |

## Сохраняемое поведение

- Тексты пар «роль — исход»: карточка хаба (5 вариантов), вводный абзац S03 (5), подсказка ввода (5 направлений), принципы, справка (`campaign-profiles.ts:61-166`, `campaign.story.ts:510-553`). Варианты passed и not_passed совпадают.
- Хаб: шапка «💬 Мои отзывы» и вводный текст (`my-reviews.story.ts:208-214`); «Метрики: M/K (N дн.)» (`:245`); ✅ при `M = K`; сквозная нумерация; заглушка «⌛ Открытых окон отзывов нет — возможность появляется после завершения потока.» (`:226`).
- S03: заголовок, «📊 Прогресс:», «Написано отзывов: M из K», «Осталось времени: N дн.», «О ком расскажешь?» (`campaign.story.ts:214-229`, `:477-487`); подписи ролей (`campaign-profiles.ts:53-56`).
- Ввод: пределы 10–3500 и тексты отказа (`campaign.story.ts:89-98`), перезапись с текущим текстом, «⚠️ Адресат недоступен.» (`:248`), «⚠️ Кампания не найдена.» (`:414`), «⌛ Возможность написать отзыв уже закрыта.» (`:132`).
- Домен не меняется: первая запись даёт событие, перезапись — нет; порядок проверок «право → окно → адресат», длина — схемой раньше всех (Ф2).
- **Тесты состава** (`grep` по всем `*.test.ts`):
  - **затронет Ф3, должны остаться зелёными:**
    - `runners/u7-bot/src/ui/open-school-bot-views.test.ts:14-29` — CH-01 по `ofSet`, новые примеры попадают сами;
    - `open-school-bot.preview.test.ts:85-128` — перечень случаев, дописывается;
    - `scripts/arch-check.test.ts:35-38` — UI-11/12/13/14/26/37/38, ARC-13/14, `UiCodeScanner`;
    - `scripts/ui-file-names.test.ts:33-36` — NM-01;
  - **не ломаются в Ф3:**
    - `open-school-bot.ui-app.test.ts:19-41` (корни приложения) и `bridge/bridge.const.test.ts:31-46` (`LEGACY_EXIT_CODES` ровно по выходам исходов сторис приложения) — сторис не в приложении, ломаются в Ф4/Ф5 (заметки);
    - `scripts/open-school.graph.test.ts:46-89` — узлы только `school`;
    - `platform/domain/src/peer-review/peer-review.module.test.ts:6-25` — перечень UC, `visible` не закреплён;
    - `platform/domain/src/open-school.app.test.ts:5-20`;
    - `runners/assembly/tests/u7-app.oplog.test.ts:225-258`;
    - наборы одного модуля `SchoolTestSet`, `CoursesTestSet`;
    - старые `campaign.story.test.ts`, `my-reviews.story.test.ts`, e2e `peer-review-*` — `visible` на исполнение не влияет (`dmg-core` `docs/reference/manifests.md:26`).

## Открытые вопросы

Стратегических нет. Тактика решена в П-9…П-21. Сброс в ход Ф3 с переигрыванием дёшев: правки представлений и кода экранов, без данных и выкатки.

## Критерии приёмки

1. Сценарии шага 2 зелёные на `RuntimeKit`. Снимки всех примеров, кроме `rewriteLong`. CH-01 (`open-school-bot-views.test.ts`) зелёный, включая `rewriteLong`. Точечные проверки представлений зелёные.
2. `visible: true` у четырёх UC; контракт экспортирует три схемы и типы. `arch:check` — 0 нарушений (UI-11/UI-12 в том числе).
3. В `platform/ui/src/peer-review/**` и `frontend/peer-review/**` нет `legacy-ui`, `MdText`, `init(resolve)`, полей с `!:`, `AsyncLocalStorage`, `TODO:`, журналирования (`grep "console\.\|logger"` пуст).
4. `peerReviewCodes()` и `peerReviewChatViews` — только в `ofSet`. `OpenSchoolBotUiAppDef`, `bridge/**`, `controllers/**` без изменений; старые тесты зелёные.
5. `.snap` содержит только тексты примеров. Текста отзыва из тест-китов в журналах нет.
6. `bun run check`, `arch:check`, `dmg:check`, `graph` зелёные. Прирост графа объяснён: модуль, сторис, 4 экрана, рёбра `reads`/`invokes`, `includes`, `leadsTo`. Прирост тестов объяснён: новые `scode`-тесты и снимки, относительно 3734 и 40 снимков (`summary.md`).
7. «Было → станет» — в брифе; в `summary.md` — ссылка (Ф7).

## Правила

- `dmg-ui`: UI-01, UI-03, UI-04, UI-06, UI-08, UI-09, UI-11, UI-12, UI-13, UI-14, UI-15, UI-16, UI-19, UI-20, UI-21, UI-23, UI-25, UI-26, UI-27, UI-28, UI-30, UI-31, UI-34, UI-37, UI-38, CH-01, NM-01; UI-07 — с Ф4.
- `dmg-core`: ARC-04, ARC-13, ARC-14, ARC-16, CODE-04, TST-03, TST-08, TST-09.
- Решения: D-UI-8, D-UI-29, D-UI-47, D-UI-50, D-UI-51, D-UI-53, D-UI-54, D-UI-96, D-UI-98, D-UI-100, D-UI-105, D-UI-107, D-UI-108, D-UI-129; D-86 (`dmg-core`); D-OS-7, D-OS-8; C-DEBT-62 (только если правится `campaign-fields.ts`).

## Расхождения spec и плана с кодом

1. **План, приёмка Ф3: «в логах и снимках нет текста отзыва».** Снимок беседы `data/conversations/` по устройству хранит последнее сообщение места, то есть цитату текущего текста до 3000 знаков (`conversation-snapshot.ts:143`, D-UI-51), и отвергнутый черновик (`input-draft.ts:113`). Критерий читается так: журналы (журнал беседы, журнал операций) и `.snap` примеров. Снимок беседы — принятый риск для `dmg-data-keeper` (Ф6).
2. **ФР-2 «возврат из кампании — на ту же страницу».** Страница не идёт в адреса кампании и ввода, возврат даёт путь беседы (П-13). С пустого пути (ссылка) — хаб, стр. 1.
3. **Р-7 «строка «отзыв отправлен» — финальный вид экрана ввода».** Прежнее сообщение уходит с последним содержимым (D-UI-51/52). «Отзыв отправлен» — заметка выхода перед видом родителя (D-UI-54/96). Она статична, без имени адресата.
4. **Р-7 «из хаба — сразу ввод».** Адресата в `MyCampaignCard` нет (`get-my-campaigns.uc.ts:14-30`), хабу нужен `getCampaignRecipients` в `reads` (П-12).
5. **План Ф3 «тексты профилей — в представления».** Подписи строк собирает `load` (UI-38: `label` — поле данных), поэтому представление их переподписывает (П-17).
6. **`platform/ui` без `dmg-core` в зависимостях** (`platform/ui/package.json:14-18`), а П-7 требует `F.sensitive` в описании UI — зависимость добавляется (ARC-14).
7. **Пределы схемы в контракте уже есть** (Ф2), а `StudentOutcome` контракт отдаёт только типом (`contract.ts:54`) — П-10.

## Риски и заметки для следующих брифов

- **Ф4.**
  - Модуль входит в приложение: сторис и уведомления в `OpenSchoolBotUiAppDef`, реестры в `OpenSchoolBotCodes.modules()` и `OpenSchoolBotViews.of`.
  - Меняются корни в `open-school-bot.ui-app.test.ts:19-41`.
  - `bridge.const.test.ts:31-46` потребует строк `LEGACY_EXIT_CODES` и для `sent`/`updated`, которые в старый механизм не идут (`after: back`; `LegacyExits.accept` для неизвестного отвечает `false`, `legacy-exits.ts:14-21`). Тесту нужен явный признак выходов для старого механизма — решить в брифе Ф4/Ф5.
  - Ссылка приглашения ведёт на `reviewCampaign` (UI-36: это не `start` — проверить, тот ли модуль владеет уведомлением).
- **Ф5.**
  - Вход меню — `ReviewHubScreenDef.at({ page: 0 })`; `mainMenu` хаба — в `LEGACY_EXIT_CODES`.
  - `/cancel` — беседе (П-6): вопрос поля после отказа схемы без кнопок.
  - E2E: возврат на ту же страницу хаба, ✅ и метрики после сохранения; журнал беседы без текста отзыва (образец — `open-school-bot-story.test.ts`, «лог без данных»).
- **Ф6.** `dmg-data-keeper`: цитата и черновик в `data/conversations/` (п. 1 расхождений). Таблица TST-08 — по карте выше.
- **Дубль вне границ.** `platform/ui/src/school/explore-school/school-reviews.screen.ts:10-22` копирует список `StudentOutcome`. После П-10 его можно заменить схемой контракта — решение оркестратора: модуль `school` вне области трека.
- **Риск UI-37.** Модуль из одной корневой сторис без источников — раздел, нарушения нет (как `courses` Ф3). Проверка — первый `arch:check` шага 1.
- **Метка Р-7 без имени адресата.** Если Нурболат захочет имя в заметке, тексту выхода нужен источник из кода — идея к `dmg-ui` (`discussion.md`), не дефект.
- **Заметку выхода видит человек.** Заметка собирается из `label` и `description` Def выхода (`conversation-replies.ts:139-150`), а гайды пишут, что `description` — для программиста. Идея к `discussion.md` `dmg-ui`: текст заметки — из кода или представления (тогда и имя адресата).
- **Длинные имена и названия** в подписях кнопок (> 64) режет страж мессенджера во время работы. CH-01 проверяет только примеры, как у `courses`.

## Навигация (пробелы гайдов `dmg-ui`)

- Текст заметки выхода с `after: 'back'` — только в D-UI-54, D-UI-96 и `packages/chat-ui/src/conversation/conversation-replies.ts:139-150`.
- Текст у `caught` с переходом — только в коде: `packages/core/src/runtime/action-run.ts:118-119`, `packages/chat-ui/src/view/screen-composer.ts:68-74`.
- «Назад» и `capabilities` в представлении — `packages/chat-ui/src/view/view-kit.ts:13-20`.
- Обрезка текста в представлении — `TextTrimmer` (`packages/chat-ui/src/limit/text-trimmer.ts:14-35`, экспорт `chat-ui/src/index.ts:60`), в гайдах представления не описана.
