# Ф3: отчёты ролей — двери отзывов и C-DEBT-72

Постановка — [plan.md](../plan.md), раздел «Постановка Ф3» (режим «По образцу»). Здесь — сжатые отчёты ролей и решения оркестратора.

## Red (`dmg-test-designer`, Sonnet)

30 красных по существу, `tsc` чистый, 988 зелёных в затронутых файлах.

- **Киты:** `learning-world`/`mentoring-world` — `campaignOf(role, total, n)`, `withCampaigns`, `withCampaignsRefusal`; по умолчанию `getMyCampaigns` → `ok([])` (иначе отказ ложно скрывал бы дверь). Субъект «Мои потоки» — `subjectContext(uuid, roles = SCHOOL_MENTOR)` с `isSchoolMentor`/`isSchoolOrganizer`/`isAdmin`. Тестовые наборы `learning` и `mentoring` включают `PeerReviewUiModuleDef` (чужой модуль, пустой реестр) — для адреса `reviewHub`.
- **scode «Моя учёба»:** пример `withReviews`; блок двери (10): видна при `subject` с `total > 0`, скрыта — пусто / `mentor` / `total: 0`; не первая в списке; режимы «запись», «список», «не записан»; отказ чтения кампаний — экран открыт; отказ `listOwnStudents` — кампании не читаются; нажатие → `reviewHub { page: 0 }`; скрытая — `unavailable`.
- **scode «Мои потоки»:** зеркальный блок по `mentor`; дверь не зависит от права создания; C-DEBT-72 — `create` скрыта админу без роли ментора школы, организатору, человеку без ролей, и у пустого списка.
- **Виды:** по одному охранному тесту (дверь вне групп рядов) — зелёные до реализации.
- **Превью:** кейсы `mentorStreams` снимаются ментором школы (ключи снимков прежние); новые — `studyHub withReviews`, `mentorStreams withReviews`, `mentorStreams live без права создания`.
- **Мир** `open-school-bot-reviews.test.ts` (4): Марина 1007 — «Моя учёба» → дверь → «💬 Мои отзывы»; ментор 1004 — «Мои потоки» с «➕ Создать поток» и дверью; админ 1005 — без «➕ Создать поток»; студент без кампании — без двери. Кампания — `completeStudent` от 1004 (≈15 строк); у Андрея 1003 кампания в фикстурах истекла.
- **Не написан:** «`create` скрыта без субъекта» — `load` «Мои потоки» без субъекта бросает (поведение не меняется).
- **Сомнение:** `campaignOf` — копия в двух китах (пакеты независимы) — хвост приёмки вместе с `foreign`/`movedTo` Ф2 (вынос в `@u7-scl/fe-app/testing`).

## Экспорт `StreamPolicy` (flash, `mm-F3-policy`)

`platform/domain/src/stream/contract.ts`: экспорт `StreamPolicy` с JSDoc «кто и зачем», шапка — «Policy — по нужде клиентов». biome, `tsc`, `arch:check` чистые. 24 с, $0.007.

## Реализация (`dmg-ui-author`, Sonnet)

- Описание: `writeReviews` на «Моя учёба» (после `toStream`) и «Мои потоки» (после `create`), `reads` += `GetMyCampaignsUcDef`, поле `reviews` (после ревью — `hasReviews`), примеры `withReviews`, `leads` += `WriteReviewsStoryDef` в `myStudy` и `myStreams`.
- Код: чтение кампаний с изоляцией отказа; `create` — `Availability.policy(StreamPolicy.rules.canCreate, subject, undefined)` (контекст правила — `undefined`, без `as`); `MentoringSubject` расширен до формы `StreamSubject`. Виды беседы не менялись — дверь отдельной кнопкой.
- Снимки: +3, прежние не изменены (`git diff -- '*.snap'` — только добавления).
- Граф: 572 узла, 955 рёбер (Ф2 — 570 / 949); `writeReviews` ушёл из `props.roots`, рёбра `leads` `myStudy`/`myStreams` → `writeReviews`.
- Эскалации (тесты; автор не правит): шесть старых ожиданий `study-hub.scode.test.ts` под новую модель; ошибка ожидания `mentor-streams.scode.test.ts:468`; ARC-12 — метка долга в названиях тестов; e2e `streams-create` «ADMIN проходит мастер и получает отказ UC» — кнопки у админа больше нет. Решение оркестратора: правки — `dmg-test-designer`; e2e — удалить (TST-08).

## Правка тестов (`dmg-test-designer`, тот же агент)

Шесть ожиданий `study-hub.scode.test.ts` под новую модель, ожидание `mentor-streams.scode.test.ts` по миру `mixed()`, метка долга убрана из названий (ARC-12), e2e админа удалён. Гейт зелёный.

## Гейт (оркестратор)

`agent-gate` зелёный; `bun run check` — 6880 pass / 0 fail, 309 снимков (Ф2 — 6849 / 306); `git diff -- '*.snap'` — только добавления; границы — по постановке; `isSchoolMentor`/`canCreate` в `frontend/mentoring` — только `StreamPolicy.rules.canCreate`.

## Ревью (`dmg-reviewer`, Opus)

Блокирующих нет. Решения оркестратора:

| Замечание | Решение |
|---|---|
| warn TST-09: состав и порядок `actions` в тесте «набор действий» | оставлен только `primary`; порядок держат вид и снимок |
| warn TST-08: мир «студент без кампании» — дубль scode | удалён |
| warn TST-09: «двери нет — нажатие не исполняется» (поведение `ScreenUnit`) | удалены оба; в `test.each` `create` — без `act` |
| warn CODE-04: комментарий «автор о студенте (`subject`)» — смысл перевёрнут | исправлен: окно о самом человеке |
| info: описание экрана и поля — «роль автора» | «человек — субъект окна» |
| question TST-08: снимок «админ без права создания» — третья проверка | снят: scode держит правило, мир — настоящего субъекта |
| info: «без права… у пустого списка», случай «запись» в `test.each` | удалены |
| info: `withCampaignsRefusal` не используется | удалён |
| info: `reviews` читается как список | переименовано в `hasReviews` |
| info: JSDoc вида «Мои потоки», переносы строк JSDoc | исправлены |
| info: `campaignOf` — копия в двух китах | хвост приёмки трека — вместе с `foreign`/`movedTo` Ф2 (вынос в `@u7-scl/fe-app/testing`) |
| question ERR-07: отказ чтения кампаний без `warn` | не нужен: oplog журналирует и query-UC (`operation-from-def.ts`, D-73), как у `hasStudy` меню |

### TST-08: удалённые тесты

| Тест | Что защищал | Где покрыто / почему не нужен |
|---|---|---|
| e2e `streams-create` «ADMIN вне списка школы проходит мастер и получает отказ UC» | админу показан мастер, UC отказывает | поведение сменилось (кнопки у админа нет); отказ — `stream.policy.test.ts:50`, `create-stream.uc.test.ts:134` (`ACCESS_DENIED`); нет кнопки — scode «по праву создания» и мир 1005; показ отказа формы — `stream-create.scode.test.ts:319`. Путь «админ по старому коду `mentor:create-stream:start`» сквозным тестом не покрыт до Ф4/Ф5 — принято |

## Правка по ревью (flash, `mm-F3-review-fix`) и итог фазы

`reviews` → `hasReviews`; тексты и JSDoc; удалены дубли и тесты фреймворка (7 тестов, 1 снимок), `withCampaignsRefusal` и осиротевшее поле кита. Итог Ф3: `bun run check` — 6874 pass / 0 fail, 308 снимков (Ф2 — 6849 / 306: +25 тестов, +2 снимка `withReviews`); граф — 572 узла, 955 рёбер, без нарушений; `writeReviews` — не корень.
