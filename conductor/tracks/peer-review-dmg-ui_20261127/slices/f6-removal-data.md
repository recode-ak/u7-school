# Бриф: Ф6 «Удаление и данные»

Трек — [spec.md](../spec.md) (Р-2, Р-11, ФР-8, критерии 1, 8, 9), [plan.md](../plan.md), «Фаза 6». Режим — «По образцу», образец — удаление `courses` в Ф7:
- код — `6be9f25fb`;
- бриф — `slices/f7-removal.md` в истории git;
- итог — `conductor/archive/courses-dmg-ui_20261126/summary.md`, разделы «Ф7» и «Данные (Ф7)».

Черновик — `dmg-tech-lead` (Opus), 2026-11-27; приёмка и правки — оркестратор (шаги 3–4 выполнены параллельно с брифом, П-55). Сверено чтением и прогоном тестов на `c52773483` (код Ф5 — `e69400407`), с картами TST-08 брифов Ф3–Ф5 и с `scripts/`, `.dmg/config.json`, `conductor/`.

С Ф5 старого контроллера в сборке нет. В Ф6 удаляются его файлы, старые e2e и код, который служил только им. `testCallers` переносится в `controllers/shared`, S08 описывается в заготовке «Мой профиль», `dmg-data-keeper` проверяет живые данные. Для человека поведение не меняется.

## Цель

- Критерий 1 spec: `grep` по `controllers/peer-review` и `PeerReviewController` пуст (исключения — в «Критериях приёмки»).
- Критерий 8 (часть Ф6): S08 описан в `conductor/roadmap/my-profile.md` так, что сторис строится без вопросов. Указатель у `listMyReviews` уже есть (`platform/domain/src/peer-review/review/uc/list-my-reviews.uc.ts:11`).
- ФР-8: каждый удалённый тест — строкой TST-08 «что защищал → где покрыто / почему не нужен». Строки идут в `summary.md`.
- Отчёт `dmg-data-keeper`. Гейт зелёный. Число тестов объяснено таблицей.

## Границы

Пути `controllers/`, `core/`, `legacy-ui/`, `bridge/` — внутри `runners/u7-bot/src/`.

- **Удаляются целиком:**
  - `controllers/peer-review/**`, 15 файлов:
    - `controller{,.test}.ts`, `ui-spec.md`;
    - `stories/campaign.story{,.test}.ts`, `my-reviews.story{,.test}.ts`, `scope-reviews.story{,.test}.ts`, `reviews-for-me.story{,.test}.ts`;
    - `stories/review-render{,.test}.ts`, `campaign-profiles.ts`, `peer-review-dmg.test-kit.ts`;
  - `runners/u7-bot/tests/e2e/peer-review-{hub,view,campaign,reviews-for-me,smoke}.e2e.test.ts` (5 файлов).
- **Правятся в коде:**
  - `controllers/shared/routes.ts:57-61` — блок `peerReview` удаляется;
  - `controllers/shared/uc-dispatch.test-kit.ts` — сюда переезжает `testCallers` (П-47);
  - 15 импортов `testCallers` — меняется только путь:
    - `learning`: `stories/hub.test.ts:9`, `stories/nav-tree.test.ts:8`, `stories/progress.test.ts:7`, `stories/step-view.test.ts:8`;
    - `mentor`: `stories/activate-stream.test.ts:9`, `stories/create-stream.test.ts:15`, `stories/monitor.test.ts:6`, `stories/my-streams.test.ts:7`, `stories/view-stream-mentor.test.ts:16`;
    - `questionnaire`: `stories/questionnaire-dmg.test-kit.ts:17` (и реэкспорт `:25`);
    - `streams`: `controller.test.ts:5`, `stories/inactivity.story.test.ts:16`, `stories/stream-catalog.story.test.ts:5`, `stories/view-stream.status-mark.test.ts:8`, `stories/view-stream.story.test.ts:21`;
  - `core/u7-bot-ui-story.ts` и `core/u7-bot-ui-story.test.ts` — сироты (П-49);
  - `runners/u7-bot/tests/e2e/peer-review-notifications.e2e.test.ts:28` — только комментарий (П-54);
  - пример хаба для пробела G1 (П-45):
    - `platform/ui/src/peer-review/write-reviews/review-hub.screen.ts` (примеры, `:150-240`);
    - `runners/u7-bot/src/ui/open-school-bot.preview.test.ts:136-140` (строка `cases`);
    - `runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap` (одна новая запись);
  - тест совместимости данных (П-55) — `runners/u7-bot/tests/e2e/peer-review-bridge.e2e.test.ts` (новый `describe`).
- **Правятся в документах** (П-50):
  - `.dmg/config.json:74-77` — исключение `docs.exempt` на `ui-spec.md`;
  - `conductor/roadmap/metrics/peer-review-system.md:5` — ссылка на `ui-spec.md`;
  - `conductor/architecture/ui/bot-controller.md:21` — строка дерева;
  - `conductor/architecture/ui/bot-ui-story.md:29` — «`findUser`/`findUsers`»;
  - `legacy-ui/content-nav/content-nav.md:79` — правило про `pagedScreen`;
  - `conductor/roadmap/my-profile.md:9-11` — раздел S08 (П-51);
  - `conductor/tracks.md` — кандидат `[?]` (П-51);
  - `docs/backup.md:34-35` — строка о тексте отзыва в снимках бесед (П-55).
- **Не трогать:**
  - `bridge/**` (мост Ф5), `src/ui/**` (кроме строки `cases` и снимка), `legacy-ui/**` (кроме `content-nav.md:79`);
  - `frontend/**`, `platform/**` (кроме примера хаба), `backend/**`;
  - e2e `peer-review-notifications` (кроме комментария `:28`), `peer-review-bridge` (кроме нового `describe` П-55) и прочие e2e;
  - `tests/worlds/**`: миры от старого контроллера не зависят, там только типы `StudentOutcome` и кампании мира (`builder.ts:4,360`, `materializer.ts:27,111-113`);
  - пакеты `dmg-core` и `dmg-ui`; `data/`;
  - смысловые документы Ф7: `controllers-transition.md`, `controller-to-dmg-ui.md`, роль `dmg-ui-author`, `peer-review-system.md:32`.

## Решения брифа

- **П-44. Состав удаления — по «Границам», в одном коммите с переносом и правками документов.**
  - `create-ui-app.ts` уже без старого контроллера: опция `peerReviewController` — это мост Ф5 (`create-ui-app.ts:34,49,68,80,124`; `create-ui-app.test.ts:165` закрепляет `getController('peer-review')` — мост). Удалять в нём нечего (расхождение 2).
  - Комментарий `scope-reviews.story.ts:22` уходит вместе с папкой. Документы на него не ссылаются: упоминание есть только в `summary.md:60` трека.
  - Тексты `campaign-profiles.ts` уже есть в `frontend/peer-review/chat/src/shared/stream-fate-profile.ts` (сверено построчно: заголовки, карточки хаба, вводные абзацы S03, подсказки ввода).
  - Подписи исходов из `review-render.ts` уже есть в `frontend/peer-review/chat/src/shared/review-texts.ts`.
- **П-45. Пробел TST-08 G1 закрывается до удаления (оркестратор); G2 принимается.** Подробно — раздел «Пробелы».
  - G1: пример хаба `completed`: одна карточка субъекта, `subjectOutcome: 'completed_not_passed'`, `done: 1`, `total: 3`, без `recipientId`. Строка `[ReviewHubScreenDef, 'completed']` в `cases` (`open-school-bot.preview.test.ts:136-140`).
  - Снимок пишется прогоном файла без `CI`. В `.snap` должна появиться ровно одна новая запись — с «Ты завершил обучение. Поделись впечатлениями…» и «Метрики: 1/3 (5 дн.)».
  - CH-01 (`open-school-bot-views.test.ts:14`) подхватит пример сам.
  - Переиграть — принять потерю строкой в `summary.md`.
- **П-46. `peer-review-smoke.e2e.test.ts` (1 тест) — дубль, удаляется.** Цепочка «судьба → ER → кампания видна `getMyCampaigns`» уже закреплена:
  - e2e моста 2 (`peer-review-bridge.e2e.test.ts:167`: после `completeStudent` кнопка меню есть, значит `getMyCampaigns` непуст);
  - `peer-review-notifications.e2e.test.ts:184`;
  - `runners/assembly/tests/u7-app.student.test.ts:179-201`;
  - `backend/peer-review/src/review-campaign/er/create-student-campaign.er.test.ts`, `get-my-campaigns.uc.test.ts`.
  - Шапка файла («Фаза 6, задача 1» прошлого трека) устарела.
- **П-47. `testCallers` → `controllers/shared/uc-dispatch.test-kit.ts`.**
  - Кит — общая механика моков `story.init({ appApi, callers })` (`dispatchOver`, `refuse`). Резолвер `callers` — его пара. Курсы положили свой кит в `controllers/shared` (`6be9f25fb`).
  - Переносится только `testCallers` с JSDoc «Резолвер `Caller` приложения (D-50)…»; в кит добавляется импорт `UserCaller` из `dmg-core`.
  - `Refusal`, `refuse`, `PeerReviewAnswers`, `peerReviewDispatch` старого кита нужны только удаляемым тестам. Одноимённые `refuse` в `frontend/courses` — свои, из `dmg-ui/testing`.
  - Зависимостей от удаляемого у кита нет: `peer-review-dmg.test-kit.ts:1-5` — `bun:test`, контракты домена, `dmg-core`.
  - Отвергнуто: новый `controllers/shared/test-callers.test-kit.ts` — лишний файл на одну константу; `core/user-actor.test-kit.ts` — Р-11 назвал `controllers/shared`.
  - Переиграть — `git mv` в отдельный файл, те же 15 строк импорта.
- **П-48. `Routes.peerReview` удаляется целиком (`routes.ts:57-61`).**
  - Единственный потребитель `campaignList` — удаляемый `peer-review-campaign.e2e.test.ts:96,310`.
  - Код карточки потока живёт в `bridge/bridge.codes.ts` (П-37).
  - `bridge.const.ts:14` импортирует `Routes` ради других маршрутов — не трогать.
- **П-49. Сироты `U7BotUiStory` удаляются вместе с единственными потребителями** (принято оркестратором).
  - Что удаляется в `core/u7-bot-ui-story.ts`:
    - `botPaginator` (`:275`), `pagedScreen` (`:285`), `cardPagedScreen` (`:333`) — с заголовком секции `:271`;
    - их типы `PagedScreenOpts`, `CachedPaged`, `CardPagedScreenOpts`, `CachedCards` (`:35-99`);
    - `findUsers` (`:255-268`);
    - импорты, ставшие лишними: `BotPaginator` (`:28`), `Page`, `Paged` (`:24-25`), `mdConcat`, `mdRaw` (`:30`), `GetUsersByIdsUcDef` (`:2`), если не нужен. Ориентир — biome и `tsc`.
  - Что удаляется в `core/u7-bot-ui-story.test.ts`:
    - 4 теста `findUsers` (`:715`, `:732`, `:741`, `:748`);
    - метод `many` у `ProfileStory` (`:622-624`);
    - заголовок describe `:595` → «U7BotUiStory.findUser»; комментарий `:593`.
  - Проверено `git grep` по `src` и `tests`: вне `controllers/peer-review` этих методов никто не зовёт. `findUser` используют `learning`, `mentor`, `questionnaire`, `streams` — остаётся.
  - Сироты `legacy-ui` — `BotPaginator` (`legacy-ui/bot/page-nav.ts:20`), экспорты `Page`/`Paged`, проводка `DialogCache` в `init` — не трогаются и в долг не пишутся: `legacy-ui` уходит целиком (D-OS-5), сироты уйдут с ним. Строка «Дубль/сирота вне границ» — в отчёт.
  - Переиграть — оставить методы и записать сирот в долг. Тогда тестов на 4 больше.
- **П-50. Документы в Ф6 — только то, что ломает `docs:check` или критерий 1 и прямо описывает удаляемый код.**
  - `.dmg/config.json:74-77`: исключение на `ui-spec.md` удаляется (и запятая `:73`). Иначе `docs:check` выдаст ошибку «исключение на несуществующий путь» (`node_modules/dmg-core/src/cli/docs/docs-checker.ts:50-54`).
  - `peer-review-system.md:5`: ссылка `[спека UI отзывов](…/controllers/peer-review/ui-spec.md) (экраны S01–S07)` заменяется путём в бэктиках, без ссылки: «описание UI — `platform/ui/src/peer-review/` (хаб, кампания, ввод, справка, отзывы потока, три уведомления); прежняя спека — в истории git, `c52773483`». Ссылки в документах проверяются.
  - `bot-controller.md:21`: `PeerReviewController … — реестр сторис взаимной проверки` → `PeerReviewBridgeController (runners/u7-bot) — мост `peer-review`: «💬 Отзывы» и коды `peer-review:*` → экран `dmg-ui` по адресу`. Образец — строка `CourseBridgeController` (`:17`).
  - `bot-ui-story.md:29`: «`findUser`/`findUsers`» → «`findUser`».
  - `content-nav.md:79`: строка «Не тащить `pagedScreen` в карточки…» удаляется.
  - В Ф7 по плану:
    - `controllers-transition.md:14,42` (`review-render`, `Routes.peerReview.*`) и итог «переведён»;
    - `peer-review-system.md:32` (приглашения «временным проактивом `invite`» — неверно с Ф4);
    - `controller-to-dmg-ui.md`, роль `dmg-ui-author`.
- **П-51. S08 → `my-profile.md` в Ф6, до коммита удаления; ссылка — `c52773483`; кандидат `[?]` — тоже в Ф6.**
  - Почему `c52773483`. Старые файлы S08 не менялись после `e48050c65`, `ui-spec.md` — после `be57fe152`. Любой коммит от `c52773483` до коммита удаления несёт тот же код, а хэш известен заранее. Хэш коммита удаления в самом этом коммите не указать.
  - Раздел пишет оркестратор по черновику «S08 для `my-profile.md`» ниже.
  - Кандидат в `tracks.md`, по образцу соседних (`tracks.md:22-28`): `- [?] **Кандидат: модуль «Мой профиль» — «Отзывы мне» (S08) и экраны о себе**`, строкой ниже `*Заготовка: [./roadmap/my-profile.md](./roadmap/my-profile.md)*`, разделитель `---`.
  - Задача Ф7 «my-profile.md…, кандидат» тогда превращается в проверку (отклонение в `summary.md`). Переиграть — кандидат в Ф7, как в плане.
- **П-52. Исполнители: удаление и перенос — DeepSeek flash (`migrator`, `scripts/pi-role.ts`); Sonnet на пересмотр e2e не нужен.**
  - Вне пяти удаляемых e2e старого контроллера нет нигде: `grep PeerReviewController` даёт только их (`peer-review-campaign.e2e.test.ts:15`, `-hub:3`, `-reviews-for-me:8`, `-view:10`).
  - Оставшиеся `peer-review-{bridge,notifications}` идут на новых транспортах (`BridgeWorld`, `UiChatWorld`) и прошли ревью Opus в Ф4–Ф5.
  - Переписывать нечего — в отличие от курсов Ф7 (там Sonnet переписывал 13 чужих e2e).
  - Отклонение от таблицы плана («пересмотр e2e — Sonnet») — строкой в `summary.md` (`deepseek.md` §2).
- **П-53. Данные: `dmg-data-keeper` на flash, факты с прода снимает оркестратор.** `data/peer-review/` не меняется: схема `ReviewState` в треке поменяла только описание поля (`git diff 51bdca97 -- platform/domain/src/peer-review/review/review.state.ts`). Миграции нет.
- **П-54. `peer-review-notifications.e2e.test.ts:28`: «(старого контроллера в нём больше нет)» → «(старого контроллера нет)».**
  - Строка `:564` («Код прежнего механизма — `peer-review:campaign:list:<id>`») остаётся: такой код несут прошлые сообщения, его разбирает мост.
- **П-55. Итог данных (шаги 3–4 выполнены до удаления, оркестратор).** Отчёт роли — `.cache/f6-data/data-keeper-report.txt` (flash, $0.10, 63 хода, hit 98%, 4 мин), факты — `.cache/f6-data/prod-facts.md`. Дефектов нет, миграция не нужна, 4 низких риска (R1–R4, раздел «Данные»). Из трёх предложенных тестов совместимости берётся один — e2e на `BridgeWorld` с сессией вида прода: он закрывает и чтение сессии, и поведение человека. Кейс `json-bot-session-repo` (путь — свободная строка, `json-bot-session-repo.ts:45-49`) и фикстура снимка v1 (форма прода проверена временным тестом роли) пользы не добавляют. В `docs/backup.md` — одна строка: снимок беседы несёт личный текст отзыва и отвергнутый черновик (R3, R4).

## Пробелы TST-08 (карты Ф3–Ф5 сверены с кодом)

- **G1 — дописать до удаления (П-45).**
  - `my-reviews.story.test.ts:225` проверял текст карточки хаба у субъекта «завершил» (`completed_*`): «Ты завершил обучение. Поделись впечатлениями об учёбе…».
  - В новом коде текст есть (`stream-fate-profile.ts:62`), но ни одного снимка или проверки на него нет.
  - Примеры хаба покрывают другие пары: `student` — `dropped`; `mixed` — `dropped`, `never_started`, ментор `completed` и ментор `dropped` (`review-hub.screen.ts:47-58`, `:157-198`). Grep по `*.test.ts` и `.snap` даёт ноль совпадений.
- **G2 — принять потерю.**
  - `campaign.story.test.ts:451` проверял, что подсказка ввода у «завершил и не прошёл» совпадает с «прошёл».
  - Для экрана ввода нового прямого теста нет. Но код не различает эти исходы по устройству: ветка `default` у `askPrompt` и `hubCardText` (`stream-fate-profile.ts:143-174`, `:56-63`), вспомогательный `completed()` (`:206-208`).
  - Решение «один текст» в том же профиле закреплено проверками уведомлений (`open-school-bot.preview.test.ts:487`, `:492`). Пример G1 берёт `completed_not_passed`, так что хаб тоже показывает «завершил».
  - Переиграть — пример `toMentorNotPassed` и проверка равенства в preview (+1 тест).
- **Не пробел, заметка.** Вводный абзац S03 у ментора («Выдай отзыв о подопечном…», «Подопечный … покинул…») и у субъекта «не начал» (`stream-fate-profile.ts:75-100`) не закреплены снимками. Старые тесты их тоже не закрепляли (`campaign.story.test.ts:155-246` проверял только вариант субъекта «завершил»), так что потери нет.

## Шаги

0. **Оркестратор — TST-08 и S08, до удаления.**
   - Таблица «Судьба тестов» ниже; строки — в `summary.md` (раздел «Удалённые тесты», фаза Ф6).
   - G1 (П-45): пример, строка `cases`, снимок. Проверка — `CI=true bun test runners/u7-bot/src/ui` зелёный; `git diff --stat` `.snap` — одна новая запись.
   - `my-profile.md` — раздел S08 по черновику ниже; кандидат `[?]` (П-51).
1. **flash (`migrator`): `bun run scripts/pi-role.ts migrator <промпт> --label F6-pr-removal`.** Порядок и поручения (каждое отдельной строкой — `deepseek.md` §3):
   1. перенести `testCallers` в `controllers/shared/uc-dispatch.test-kit.ts` (П-47), затем исправить 15 импортов по списку «Границ» — меняется только путь, тела тестов не трогать;
   2. удалить `controllers/peer-review/**` и 5 e2e по «Границам»;
   3. удалить `Routes.peerReview` (`routes.ts:57-61`);
   4. удалить сирот `U7BotUiStory` и 4 теста `findUsers` (П-49); лишние импорты — по biome и `tsc`, не глушить;
   5. документы П-50 (`.dmg/config.json`, `peer-review-system.md:5`, `bot-controller.md:21`, `bot-ui-story.md:29`, `content-nav.md:79`) — дословно по брифу;
   6. комментарий `peer-review-notifications.e2e.test.ts:28` (П-54).
   - **Не трогай:** всё из «Не трогать»; `conductor/` (кроме файлов П-50), `data/`, `node_modules/`; не коммить. Красный тест вне удаляемого — не править, описать. Нужно изменить контракт или поведение — эскалация. Не ослаблять типы ради `tsc`.
   - **Готово:** `bun run lint`, `bun run tslint`, `CI=true bun test runners/u7-bot`; в конце `bun run check`; grep-критерии 1–6; отчёт: файлы, отклонения, итог команд с числами.
2. **Оркестратор — гейт:** `bun run scripts/agent-gate.ts`; `git diff --numstat` (правки только в файлах «Границ»); `bun run check`; `CI=true bun test` (числа — критерий 7); `bun run graph`.
3. **Факты с прода — выполнено** (П-55).
4. **`dmg-data-keeper` — выполнено** (П-55). Тест совместимости — flash, отдельный запуск `--label F6-pr-compat`: в `peer-review-bridge.e2e.test.ts` новый `describe` «сессия прошлой версии»: сессия вида прода `peer-review/campaign` с `input: { context: { campaignId, recipientId } }` по закрытой кампании и клавиатурой прошлого экрана; (а) текст — подсказка «Сейчас я работаю с кнопками…», UC не вызван, бот не падает; (б) прошлая кнопка `peer-review:campaign:list:<id>` (short-id после рестарта, образец `courses-bridge.e2e.test.ts:172-196`) — хаб беседы; (в) `/cancel` — меню старого механизма, ввод снят. Строка `docs/backup.md` (П-55) — оркестратор. Коммит данных — отдельно.
5. **Ревью — `dmg-reviewer` (Opus):**
   - каждая строка таблицы TST-08 против удалённого: «где покрыто» существует и проверяет то же;
   - G1 закрыт;
   - сироты (П-49): нет ли новых;
   - ссылки документов;
   - `my-profile.md` — «сторис строится без вопросов» (критерий 8);
   - тест совместимости П-55.
6. **Оркестратор:** `summary.md` (строки TST-08 Ф6, числа, «Данные (Ф6)», отклонения П-51 и П-52, строка пилота flash: $, ходы, круги); план; коммиты — удаление (шаги 0–2), данные (шаг 4).

## Было → станет

**Для человека** поведение не меняется: старый контроллер вне сборки с Ф5 (П-36). Все строки «было → стало» трека — в брифах Ф3–Ф5.

**Для программиста:**

| Было | Станет | Решение |
|---|---|---|
| `controllers/peer-review/**`, 15 файлов, вне сборки (с Ф5) | удалены | П-44 |
| 5 e2e на `createTestBotTransport` с `new PeerReviewController()` | удалены; e2e отзывов — `peer-review-bridge`, `peer-review-notifications` | П-44, П-46 |
| `testCallers` в `controllers/peer-review/stories/peer-review-dmg.test-kit.ts:55-58`, 15 импортов | `controllers/shared/uc-dispatch.test-kit.ts` | П-47 |
| `Routes.peerReview.campaignList` (`routes.ts:57-61`) | нет; коды отзывов — `bridge/bridge.codes.ts` | П-48 |
| `U7BotUiStory.pagedScreen`, `cardPagedScreen`, `botPaginator`, `findUsers` | нет | П-49 |
| Описание S08 — в `ui-spec.md` старого контроллера | `conductor/roadmap/my-profile.md` со ссылкой на `c52773483` | П-51 |
| `docs.exempt` на `ui-spec.md` | нет | П-50 |

## Судьба тестов (TST-08)

Сокращения новых тестов:
- `BR` — `runners/u7-bot/tests/e2e/peer-review-bridge.e2e.test.ts`, «e2e N»: 1 `:157`, 2 `:167`, 3 `:192`, 4 `:215`, 12 `:234`, 5 `:265`, 7 `:293`, 8 `:318`, 11 `:340,:357`, 14 `:372`, 9 `:407`, 6 `:480`, 13 `:550,:563,:575,:586`;
- `NT` — `…/tests/e2e/peer-review-notifications.e2e.test.ts`;
- `BRC` — `runners/u7-bot/src/bridge/peer-review-bridge-controller.test.ts`;
- `HUB`, `CMP`, `INP`, `GUI` — `frontend/peer-review/logic/src/write-reviews/review-{hub,campaign,input,guide}.scode.test.ts`;
- `S07` — `frontend/peer-review/logic/src/read-scope-reviews/scope-reviews.scode.test.ts`;
- `PRV` — `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` (строки — по `c52773483`; после примера G1 на HEAD — +1 со строки `:138`); «снимок X y» — `__snapshots__/open-school-bot.preview.test.ts.snap`;
- `LEX` — `runners/u7-bot/src/bridge/legacy-exits.test.ts`;
- `CAP` — `runners/u7-bot/tests/data-capsule.test.ts`.

**`controller.test.ts` (1):**

| Тест | Где покрыто / почему не нужен |
|---|---|
| `:5` состав сторис реестра | реестр удалён; состав приложения — `open-school-bot.ui-app.test.ts`, `create-ui-app.test.ts:165` (`peer-review` — мост) |

**`my-reviews.story.test.ts` (18):**

| Тест | Где покрыто / почему не нужен |
|---|---|
| `:67` кнопка меню | BRC `:107`, BR 2 |
| `:82` нет кампаний — нет кнопки | BRC `:123`, BR 1 |
| `:90` вызовы `getMyCampaigns` и `listMyReviews` | BRC `:135` (только `getMyCampaigns`: `listMyReviews` в меню отменён Р-1) |
| `:101` кнопка при одних отзывах мне | отменено (Р-1, Р-2); обратное закрепляет BR 1 |
| `:225` интро, карточка «завершил», метрики, кнопка с номером | интро и метрики — снимок `reviewHub student`; кнопки — PRV `:353`; текст «завершил» — **G1** (пример `completed`) |
| `:243` «забросил» / «не начал», разделитель | снимок `reviewHub mixed` |
| `:265` ментор, имя пачкой, «N. Отзыв об {Имя}» | HUB `:114`, снимок `mixed` |
| `:287` ментор, подопечный выбыл | снимок `mixed` (карточка 4) |
| `:298` нумерация, «Главное меню» последним | снимок `mixed`, PRV `:353`, HUB `:356` |
| `:314` ✅ при `done === total` | HUB `:158`, снимок `mixed` |
| `:335` нет кампаний — заглушка | HUB `:78`, снимок `reviewHub empty` |
| `:346`, `:354` «📥 Отзывы мне» | отменено (Р-2) → `my-profile.md` |
| `:365` запасное «студент» | HUB `:143`, снимок `unnamedSubject` |
| `:426` страницы по бюджету, лимит 4096 | HUB `:184` (по 5 карточек), снимок `paged`, CH-01 `open-school-bot-views.test.ts:14` |
| `:445` `hub-page:N`, сквозные номера, предел | HUB `:197`, `:209` |
| `:470` кэш: домен не перечитывается | отменено: кэша в беседе нет |
| `:483` одна страница без навигации | HUB `:219` |

**`campaign.story.test.ts` (29):**

| Тест | Где покрыто / почему не нужен |
|---|---|
| `:155` S03: шапка, вводный абзац, прогресс, «О ком расскажешь?», «↩️ Мои отзывы» | снимок `reviewCampaign student`, PRV `:289` |
| `:189` роли в кнопках, ✅ | PRV `:371`, CMP `:54` |
| `:209` код кнопки адресата `open` | CMP `:165`, `:231` (действие строки — ввод адресату; кода нет) |
| `:226` `NOT_FOUND` | CMP `:192`, снимок `missing` |
| `:246` автор-ментор — адресаты-студенты | CMP `:100` |
| `:269` единственный адресат — сразу ввод | HUB `:332` (из хаба); по ссылке — S03 с одной строкой (Р-7, CMP `:150`) |
| `:294` единственный ✅ — перезапись | HUB `:332` + INP `:98` |
| `:324` студент о студенте, ввод, «Назад» | снимок `reviewInput toPeer`, PRV `:289-317`, INP `:252` |
| `:357` «Назад» в список кампании | BR 5 |
| `:374` ментор о студенте | снимок `mentorToStudent`, INP `:144` |
| `:393` адресат-ментор | снимок `toMentorCompleted` |
| `:407` справка — инфо-сообщение | поведение изменено (Р-7): экран — GUI `:11`, `:25`, снимок `reviewGuide default`, PRV `:320-337` |
| `:427` «завершил и прошёл» | снимок `toMentorCompleted` |
| `:451` не прошёл ≡ прошёл | **G2** — принято (раздел «Пробелы») |
| `:474` «не начал» | снимок `toMentorNeverStarted` |
| `:499` «забросил» | снимок `toMentorDropped` |
| `:523` короткий текст | INP `:279`, BR 7 |
| `:553` длинный текст | INP `:279` |
| `:582` сохранён, список с ✅ | INP `:252` (`sent`), BR 5 |
| `:641` единственный адресат — хаб | BR 6 |
| `:670` ошибка сохранения | INP `:372` (вид отказа беседы) |
| `:696` окно истекло | INP `:354` (`WINDOW_CLOSED` → `closed`), снимок `reviewInput closed` |
| `:726` перезапись с текущим текстом | INP `:98`, снимок `rewrite`, PRV `:270` (`rewriteLong`, CH-01) |
| `:759` ввод заменяет текст | INP `:266` (`updated`); домен — `backend/peer-review/src/review/uc/create-review.uc.test.ts` |
| `:804` отзыв не найден — обычный ввод | INP `:115` |
| `:821`, `:840`, `:859`, `:890` страница в кодах | отменено: путь беседы; возврат на ту же страницу — BR 6 |

**`scope-reviews.story.test.ts` (9):**

| Тест | Где покрыто / почему не нужен |
|---|---|
| `:133` блок адресата, роли, исход | S07 `:239`, `:268`; снимок `scopeReviews grouped`; PRV `:414`, `:423` |
| `:167` `student_mentor` | S07 `:268` |
| `:199` один пакетный запрос имён | S07 `:343` |
| `:249` «неизвестно» | S07 `:329`, снимок `unknownNames`, PRV `:446` |
| `:279` «Назад к потоку» | S07 `:620`, LEX `:133`, BR 4 |
| `:292` пусто | S07 `:217`, `:231`, снимок `empty` |
| `:309` потока нет | S07 `:151` |
| `:325` ≥ 3 страниц, листание | S07 `:371-519`, `:559-609`; снимок `paged`; PRV `:403` |
| `:366` номер за пределами | S07 `:536`, `:609` |

**`review-render.test.ts` (4):**

| Тест | Где покрыто / почему не нужен |
|---|---|
| `:15` дата в зоне школы | отменено (Р-2): дата была только в S08 → `my-profile.md` |
| `:29` роли по направлению | S07 `:268` |
| `:44` исход только у автора-студента | S07 `:289`, PRV `:423` |
| `:63` карточка S08, MarkdownV2 | отменено (Р-2; MarkdownV2 — текст беседы без `parse_mode`) → `my-profile.md` |

**`reviews-for-me.story.test.ts` (10: `:124`, `:157`, `:195`, `:217`, `:239`, `:250`, `:263`, `:274`, `:323`, `:340`):** отменено (Р-2). Поведение описано в `my-profile.md`.

**`peer-review-hub.e2e.test.ts` (6):**

| Тест | Где покрыто / почему не нужен |
|---|---|
| `:75` карточка субъекта M/K → S03 | BR 5 |
| `:99` карточка ментора «отзыв о {Имя}» | HUB `:114`, снимок `mixed`, BR 6 |
| `:136` истёкшее приглашение — «Кампания не найдена» | поведение изменено (П-39): BR 13 `:586` — хаб «Открытых окон нет» |
| `:235` P6-17, две страницы | HUB `:184`, `:197`, `:229`; BR 6 |
| `:260` P6-18, окна истекли — заглушка с входящими | заглушка — HUB `:78`, снимок `empty`; «с входящими» — Р-2 |
| `:293` P6-49, «Неизвестная команда» | поведение изменено: хаб — BRC `:188` (строки «неизвестная история», «прочее действие кампании») |

**`peer-review-view.e2e.test.ts` (5):**

| Тест | Где покрыто / почему не нужен |
|---|---|
| `:154` кнопка карточки → S07 | BR 4 |
| `:172` «Назад к потоку» | BR 4, LEX `:133` |
| `:256` ≥ 3 страниц, правка на месте, кэш | кэш отменён; раскладка — S07 `:371-536`, снимок `paged`; правка того же сообщения при листании беседы — CAP `:81` (тот же механизм на отзывах школы) |
| `:343` P6-47, пусто | S07 `:217`, `:231`, снимок `empty` |
| `:357` P4-70, у ментора кнопки нет | не поведение `peer-review`: точный список кнопок менторской карточки без «💬 Отзывы» — `controllers/mentor/stories/view-stream-mentor.test.ts:174` (`toEqual`) |

**`peer-review-campaign.e2e.test.ts` (9):**

| Тест | Где покрыто / почему не нужен |
|---|---|
| `:71` сквозной путь: судьба → S03 → ввод → сохранение → перезапись | BR 5, BR 7; NT `:209` (три адресата); снимки `reviewCampaign student`, `reviewInput toMentorCompleted`, `rewrite`; INP `:98`, `:266`. Изменено: справка — экран (Р-7); финальная строка «✅ Отзыв отправлен» без имени (бриф Ф3, расхождение 3) |
| `:241` 1/3 → 2/3, ✅ по адресатам | BR 5, CMP `:54`, HUB `:158` |
| `:286` «забросил», единственный адресат → ввод → хаб | HUB `:332`, BR 6, снимки `reviewCampaign dropped`, `reviewInput toMentorDropped` |
| `:374` P6-22, кампании нет | CMP `:192`, снимок `missing`; по коду — хаб (BRC `:197`, BR 13 `:563`) |
| `:385` P6-26, адресат вне списка | INP `:164`, снимок `noRecipient` |
| `:396` P6-28, неизвестный `campaign:*` | поведение изменено: хаб (BRC `:188`) |
| `:408` P6-30, > 3500, ввод сохранён | INP `:279` (UC не вызван, экран остаётся); черновик — Ф1, б2 |
| `:423` P6-35, кампания исчезла | поведение изменено: перехват → `missing` (INP `:354`) |
| `:450` P6-34, окно закрылось | поведение изменено: перехват → `closed` (INP `:354`, `:217`; снимок `reviewInput closed`) |

**`peer-review-reviews-for-me.e2e.test.ts` (4: `:83`, `:136`, `:167`, `:184`):** отменено (Р-2). Сценарии — в `my-profile.md`. Обратное `:136` закрепляет BR 1.

**`peer-review-smoke.e2e.test.ts` (1, `:61`):** дубль (П-46).

**`core/u7-bot-ui-story.test.ts`, `findUsers` (4: `:715`, `:732`, `:741`, `:748`):** метод без потребителей (П-49). Чтение имён пачкой у новых экранов — HUB `:114`, S07 `:343`.

**Добавляется:** PRV, снимок `reviewHub completed` (G1); e2e совместимости данных (П-55, 3 теста).

**Числа (база 3970 pass, 75 снимков, 377 файлов):**
- тестов 3970 → 3874: −71 юнит, −25 e2e, −4 `findUsers`, +1 G1, +3 П-55;
- снимков 75 → 76;
- файлов тестов 377 → 366;
- граф 263/385 без изменений: старый контроллер и примеры граф не видит (D-UI-118, `open-school-bot-views.test.ts:9`).

## S08 для `my-profile.md` (черновик раздела, П-51)

Заменяет `my-profile.md:9-11`.

> ## S08 — «Отзывы мне»
>
> **Источник — коммит `c52773483`** (`git show c52773483:<путь>`):
> - `runners/u7-bot/src/controllers/peer-review/stories/reviews-for-me.story.ts` (экран) и `review-render.ts` (карточка, дата);
> - `my-reviews.story.ts` (кнопка хаба, условие меню) и `ui-spec.md` §S08;
> - тесты `reviews-for-me.story.test.ts`, `review-render.test.ts` и e2e `runners/u7-bot/tests/e2e/peer-review-reviews-for-me.e2e.test.ts`.
>
> **Кто и зачем.** Любой человек, которому адресован хотя бы один отзыв (студент, ментор, админ), читает все отзывы о себе. Только чтение.
>
> **Вход (было).**
> - Кнопка «📥 Отзывы мне» в хабе «💬 Мои отзывы» — своим рядом перед «↩️ Главное меню». Видна, если `listMyReviews` непуст.
> - Без живых кампаний хаб был заглушкой «⌛ Открытых окон отзывов нет — возможность появляется после завершения потока.» с той же кнопкой.
> - Кнопка меню «💬 Отзывы» была видна при живых кампаниях **или** при отзывах мне. С трека `peer-review-dmg-ui` — только при живых кампаниях (Р-1). Вход в S08 выбирает spec «Мой профиль».
>
> **Данные.**
> - UC `listMyReviews` модуля `peer-review`, вход `{}`; необязательный фильтр `direction` / `recipientId` / `campaignId`.
> - Ответ `reviews[]`: `reviewId`, `scopeId`, `authorId`, `direction`, `authorOutcome?`, `text` (`F.sensitive`), `createdAt`.
> - Порядок даёт UC: новые наверху (`createdAt` ↓, затем `uuid` ↓). Policy `allowAll`: адресат — сам вызывающий.
> - Имена авторов — один `getUsersByIds` по уникальным `authorId`; названия потоков — `getStream` по каждому уникальному `scopeId`.
> - В Def нет `visible: true`: включить в коммите с экраном (UI-11, UI-12).
>
> **Экран — одна карточка на экран:** (блок шаблона, индикатор, роли, исходы, дата, «неизвестно», кнопки, пусто, «не переносится», сценарии-проверки, «решить в spec») — дословно в `my-profile.md`.

## Сохраняемое поведение

- Всё видимое человеку — как после Ф5: мост, уведомления, экраны беседы.
- **Зелёные без правки тел:**
  - `create-ui-app.test.ts:165` (`peer-review` — мост);
  - `open-school-bot.ui-app.test.ts`, `bridge.const.test.ts`, `legacy-exits.test.ts`;
  - `view-stream.story.test.ts:801-837` (код и видимость кнопки карточки);
  - `peer-review-{bridge,notifications}.e2e`;
  - `tests/helpers/fixture-loader.test.ts:36-37`;
  - `platform/domain/src/open-school.app.test.ts:12`;
  - `runners/assembly/src/infra/data-dir-audit.test.ts:23`;
  - `runners/assembly/tests/u7-app.{student,oplog}.test.ts`;
  - `scripts/open-school.graph.test.ts`.
- **15 файлов с `testCallers`** — меняется только путь импорта (список в «Границах»).
- **Тесты состава** (`grep` по всем `*.test.ts` на `PeerReviewController`, `Routes.peerReview`, `peer-review-dmg.test-kit`, `'peer-review'`): вне удаляемых файлов состав `peer-review` закрепляют только перечисленные выше — правка не нужна.

## Данные (шаги 3–4, П-55)

Факты прода (v0.6.0, только чтение): 34 сессии; `peer-review/campaign` — 3, у всех `input` (кампании закрыты: живых 0); 1 сессия `app/menu` с кодом `peer-review:` в клавиатуре; 3 снимка бесед `version: 1`; `data/links/` нет; 65 кампаний, 24 отзыва, 64 человека в кампаниях.

| # | Вопрос | Вердикт |
|---|---|---|
| Д-1 | сессии `peer-review/campaign` с `input` | ок: текст — подсказка «работаю с кнопками», недописанное теряется (R1, NFR); кнопка прошлого экрана (полный код или short-id, `bot-transport.ts:273-286`) → мост → хаб (кампания закрыта); `/start`, `/cancel` — меню; `/link` — отказ школы |
| Д-2 | `app/menu` с кодом `peer-review:` | ок: мост по таблице П-39 (`peer-review-bridge-controller.ts:77-122`) |
| Д-3 | путь `peer-review/bridge`, откат на v0.6.0 | ок; откат — путь не отвергается, текст — подсказка, адреса отзывов не декодируются → заметка + home (R2) |
| Д-4 | снимки бесед | v1 читается (временный тест роли на форме прода); рост ≤ 1 файла на получателя уведомления (~67), очистки нет (R3); текст отзыва (`currentText`) и отвергнутый черновик (`node_modules/dmg-ui/packages/chat-ui/src/conversation/input-draft.ts:112-118`) в снимке, каталог в бэкапе (R4, принят) |
| Д-5 | `data/links/` | ок: создаётся сам, битый файл → `undefined` (`file-link-store.ts:17-38`) |
| Д-6 | `data/peer-review/` | ок: пути и state не изменились с v0.6.0 |
| Д-7 | миграция и бэкап | миграции нет; перед выкаткой — `bash scripts/backup.sh before-deploy`, перед откатом — `before-rollback` |

## Открытые вопросы

Стратегических нет. П-44…П-55 переигрываются правкой файлов без данных и выкатки. Поведение для человека не меняется.

## Критерии приёмки

Исключения во всех `grep`: `--exclude-dir={node_modules,.cache,.git}`, `conductor/archive`, `conductor/tracks`.

1. Пусто:
   ```
   grep -rnE "controllers/peer-review|PeerReviewController" . --exclude-dir={node_modules,.cache,.git} | grep -v "^./conductor/archive/\|^./conductor/tracks/\|^./conductor/roadmap/my-profile.md:"
   ```
   `PeerReviewBridgeController` подстрокой не совпадает. В `my-profile.md` пути — исторические указатели `git show c52773483:…`.
2. Пусто: `grep -rn "Routes.peerReview\|peerReview: {" runners/u7-bot/src runners/u7-bot/tests/e2e` (ключ `peerReview` путей мира в `tests/worlds/materializer.ts:27,111` — не маршрут).
3. Пусто: `grep -rn "peer-review-dmg.test-kit\|peer-review/stories" runners scripts frontend platform backend --include=*.ts`. `grep -rln "testCallers" runners/u7-bot/src --include=*.ts | wc -l` = 16 (15 файлов + кит).
4. `ls runners/u7-bot/tests/e2e/peer-review-*` — только `peer-review-bridge.e2e.test.ts` и `peer-review-notifications.e2e.test.ts`.
5. Пусто:
   ```
   grep -n "pagedScreen\|cardPagedScreen\|botPaginator\|findUsers" runners/u7-bot/src/core/u7-bot-ui-story.ts runners/u7-bot/src/core/u7-bot-ui-story.test.ts conductor/architecture/ui/bot-ui-story.md runners/u7-bot/src/legacy-ui/content-nav/content-nav.md
   ```
6. Пусто: `grep -n "peer-review/ui-spec" .dmg/config.json conductor/roadmap/metrics/peer-review-system.md`. `bun run docs:check` зелёный.
7. `CI=true bun test`: 3874 pass, 0 fail, 76 снимков, 366 файлов. Каждое отличие объяснено таблицей.
8. `bun run check`, `arch:check`, `dmg:check` зелёные; `bun run graph` — 263/385.
9. `git diff --numstat` — только файлы «Границ»; в `data/` ни строки.
10. `my-profile.md` — раздел S08 по черновику; `list-my-reviews.uc.ts:11` (`@see`) на месте; кандидат `[?]` в `tracks.md`.
11. «Данные (Ф6)» — в `summary.md`; тест совместимости П-55 зелёный.
12. Строки TST-08 Ф6 — в `summary.md`; там же отклонения П-51 и П-52 и строка пилота flash.

## Правила

- `dmg-core`: TST-08, TST-09, CODE-04.
- `dmg-ui`: CH-01 (пример G1), UI-11, UI-12 (заметка `listMyReviews` в `my-profile.md`); D-UI-118 (граф без примеров).
- Проект: D-OS-5 (документы старого UI уходят с ним), D-OS-7, D-50 (резолвер `Caller` в ките), T-DEBT-15 (дубли вне границ), правила живых данных `AGENTS.md`. C-DEBT-58 не меняется.

## Расхождения spec и плана с кодом

1. **Р-11 «14 импортов в `mentor`, `learning`, `streams`».** Их 15: ещё `controllers/questionnaire/stories/questionnaire-dmg.test-kit.ts:17` (с реэкспортом `:25`).
2. **ФР-8 и план Ф6 «опция в `create-ui-app.ts`».** Уже мост с Ф5 (бриф Ф5, расхождение 3); удалять нечего.
3. **ФР-8 «6 e2e `peer-review-*`».** Сейчас 7 файлов: `notify` удалён в Ф4, `notifications` (Ф4) и `bridge` (Ф5) — новые. Удаляются 5: `hub`, `view`, `campaign`, `reviews-for-me`, `smoke`.
4. **ФР-8 «`campaign-profiles.ts` (тексты — в представления)».** Перенесены в Ф3 (`frontend/peer-review/chat/src/shared/`); в Ф6 только удаление.
5. **ФР-8 «миры».** `tests/worlds/**` от старого контроллера не зависят; правок нет.
6. **Не названо в spec:** исключение `.dmg/config.json:74-77` на `ui-spec.md` — без его снятия `docs:check` красный; сироты `U7BotUiStory` (П-49).
7. **Критерий 1 spec «grep пуст».** Нужны исключения: `conductor/archive`, `conductor/tracks` и `my-profile.md` (исторический указатель).
8. **План Ф7 «кандидат `[?]`, ссылка на коммит».** Перенесены в Ф6 (П-51).
9. **План, таблица моделей: «пересмотр e2e — Sonnet».** Не нужен (П-52).

## Риски и заметки для Ф7

- **Документы:**
  - `controllers-transition.md:14` (`review-render`), `:42` (`Routes.peerReview.*`) и итог «переведён»;
  - `peer-review-system.md:32` (доставка — `NotificationDef` с Ф4, а не проактив `invite`);
  - `controller-to-dmg-ui.md` — по заметкам Ф5;
  - роль `dmg-ui-author`.
- **`summary.md`:**
  - «Чего мост не воспроизводит» — список Ф5, плюс R1 (ввод старой кампании при выкатке) и R2 (откат);
  - чек-лист ручной проверки: прошлая кнопка приглашения со short-id после рестарта; сессия посреди ввода старой кампании.
- **Сироты `legacy-ui`** после П-49: `BotPaginator` (`legacy-ui/bot/page-nav.ts:20`), экспорты `Page`/`Paged`, проводка `DialogCache`, экспорт `stampedCode` тестового транспорта (`tests/helpers/test-bot-transport.ts:722`, внешний потребитель был только в удалённом `peer-review-hub.e2e`) — уходят со старым механизмом (D-OS-5).
- **Слабое покрытие нового кода (не TST-08):** вводные абзацы S03 у ментора и «не начал» без снимков.
- **Сомнение роли данных:** «мёртвый ввод» старой сессии живёт до первого нажатия (`json-bot-session-repo.ts:45-52` не сверяет `input` со сторис). Гасить его при загрузке — правка хранилища сессий вне трека; уйдёт с `legacy-ui`.

## Навигация

- Ошибка `docs:check` на исключение несуществующего пути описана только в коде: `node_modules/dmg-core/src/cli/docs/docs-checker.ts:50-54`.
- Сжатие **каждого** uuid в `callback_data`, а не только длинных кодов, — только в коде: `runners/u7-bot/src/infra/bot-transport.ts:967-976`.
- Сироты `U7BotUiStory` нашлись только перебором `git grep` по методам; инструмента «экспорт без потребителя» в `check` нет.
- Владелец путей коллекций домена — `runners/assembly/src/data-layout.ts` (через `DATA_FILES`); предела и очистки снимков бесед нет (только лимит памяти `conversations.ts`).
