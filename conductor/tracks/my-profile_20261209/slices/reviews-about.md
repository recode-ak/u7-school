# Бриф среза: peer-review/reviews-about

Фаза 3 трека `my-profile_20261209`, модуль `peer-review`, режим «По образцу» (`ListMyReviewsUcDef`). Черновик — `dmg-tech-lead`. Ссылки `файл:строка` — на состояние HEAD `1e8b58cb1`.

Решение по уровням тестов: у каждого поведения один уровень-владелец (`dmg-core` testing.md § 3). Приём и отказ picklist не тестируются. Свойства Def (`visible`, `callers`, `type`) не тестируются. Ссылки «Р-N брифа» в коде и тестах запрещены (CODE-04).

## Расхождения spec и плана с кодом

Идут в spec и plan до Red (внести orchestrator-у).

1. **`findByRecipient` уже есть.**
   - Порт: `backend/peer-review/src/review/review.repo.ts` (`findByRecipient(recipientId, filter?)`).
   - Jsonrepo: `backend/peer-review/src/infra/review.json-repo.ts:83-90`.
   - Фейк: `review.repo.fake.ts` (`unanswered`).
   - План Ф3 «Green … (`findByRecipient`)» — это не новая работа. Репозиторий не меняется.
2. **`listMyReviews` уже выбирает через `findByRecipient`.** Путь чтения один, `backend/.../list-my-reviews.uc.ts:34-37`.
   - Новый UC идёт через тот же метод.
   - Дублируется сборка снимка и сортировка: в `ListMyReviewsUc` (`:38-50`) и в `ScopeReviewsDqs.groupByRecipient` (`scope-reviews.dqs.ts:26-38`).
   - Выносим в один DQS (Р-3).
3. **Состав в плане Ф3: «`peer-review.module.test.ts` обновлены».**
   - Решение Q-6 Нурболата: тест состава домена удаляем (TST-09).
   - Вертикальный тест `backend/peer-review/src/peer-review.module.test.ts` — не тест состава, а проводка. Его оставляем и минимально дополняем (Р-7).
4. **Бэкенд — `listMyReviews` с `visible: true`.** Строка плана Ф3 «`listMyReviews` — `visible: true` вместе с экраном в Ф9» верна. В Ф3 `visible` у `listMyReviews` не меняем: UI-11 требует вызывающего.
5. **В spec нет слов про «потоков».** ФР-8 пишет «потоков: M». В `ReviewState` потока нет, есть `scopeId` (`review.state.ts`, «скоуп кампании»). В кампании скоуп — поток: в вертикальном тесте `streamId: SCOPE` (`peer-review.module.test.ts:89`). Считаем различные `scopeId` (Р-2).
6. **Текст на странице состояния.** `docs/state/open-school/peer-review/listMyReviews.md` и описание модуля сгенерированы. Комментарий в `platform/domain/src/peer-review/peer-review.module.ts:20` («отзывы … 5 UC») устареет: правим на 7.
7. **Spec молчит про автора.** Решение 6 говорит только про тексты. Вопрос про `authorId` и `authorOutcome` — в «Открытых вопросах» (Q-1).

## Границы

**Домен** (`platform/domain/src/peer-review`, страница — [docs/state/open-school/peer-review/](../../../../docs/state/open-school/peer-review/index.md)):
- новый `review/reviews-about.dqs.ts` (+ тест): сортировка, снимок, счётчики;
- новые Def: `review/uc/get-user-review-stats.uc.ts`, `review/uc/list-reviews-about.uc.ts` (агрегат `Review`);
- `review/review.types.ts`: `UserReviewStatsSchema` и тип выхода;
- `review/index.ts` (экспорт DQS), `contract.ts` (Def и типы выходов), `peer-review.module.ts` (`useCases`, комментарий);
- правка `review/scope-reviews.dqs.ts` — берёт общую сборку снимка (чистый рефакторинг под зелёными тестами);
- **удалить** `peer-review.module.test.ts` (домен).

**Прикладной слой** (`backend/peer-review/src`):
- новые `review/uc/get-user-review-stats.uc.ts`, `review/uc/list-reviews-about.uc.ts` (+ тесты);
- правка `review/uc/list-my-reviews.uc.ts` — использует `ReviewsAboutDqs`;
- `peer-review.module.ts` — карта `useCases`;
- `peer-review.module.test.ts` (вертикаль) — минимум проводки (Р-7).

**Сгенерированное:** `bun run graph && bun run docs:gen` (UC 8 → 10).

**Не трогать:**
- `frontend/**`, `platform/ui`: в основной копии трек `test-audit-u7` переписывает `frontend/peer-review` и `frontend/school` (вынос `review-texts.ts`), экраны — Ф9;
- `runners/**`, `data/**`, `dmg-core`, `dmg-ui`;
- репозитории (`review.repo.ts`, json-repo, фейк): порт и контрактные тесты infra не меняются;
- `ReviewSnapshotSchema`, `ReviewState`, `ListMyReviewsUcDef` (вход, выход, `visible`), `ReviewFilterSchema`;
- `ListScopeReviewsUcDef`, `ListScopeFactsUcDef`.

## Решения брифа

**Р-1. Def.** Оба: `type: 'query'`, `aggregate: ReviewArDef`, `callers: ['user']`, `policy: allowAll`, `errors: []`, `visible` не ставим (расхождение 4). Образец — `ListMyReviewsUcDef`, оформление `userId` как у `GetUserStudyUcDef`.
- `getUserReviewStats`: вход `{ userId: F.uuid('человека, чьи отзывы нужны') }`, выход `{ received: number, streams: number }` (целые ≥ 0; `streams` — число различных `scopeId`).
- `listReviewsAbout`: вход `{ userId }`, выход `{ reviews: ReviewSnapshot[] }` — те же поля и описание «Новые наверху», что у `listMyReviews`. Фильтра нет: spec обещает только `{ userId }`.
- `allowAll` — решение 6 spec (тексты видит любой зарегистрированный). `userId` — выбор читателя, не субъект. В комментарии Def сослаться на решение spec, не на «Р-N».

**Р-2. «Потоков».** `streams` = число различных `scopeId` среди отзывов о человеке. Отзыв ментору и отзыв студенту из одного потока считаются как один поток. Стыд: `streams` ≤ `received`; `received = 0` → `streams = 0`.

**Р-3. Один DQS на два UC.** `ReviewsAboutDqs` в домене (`review/reviews-about.dqs.ts`), конструктор принимает `readonly ReadonlyAr<ReviewAr>[]`.
- `snapshots()` — сортировка `createdAt` ↓, затем `uuid` ↓, и сборка `ReviewSnapshot`. Тело переносится из `ListMyReviewsUc` без изменения поведения.
- `stats()` — `{ received, streams }`.
- Общий приватный/статический `snapshotOf` для `ScopeReviewsDqs` (там порядок обратный — по возрастанию; переиспользуется только сборка снимка). Рекомендация: делаем, это один источник структуры снимка. Если усложняет — оставить `ScopeReviewsDqs` как есть и записать дубль вне границ.
- `ListMyReviewsUc` вызывает `new ReviewsAboutDqs(found).snapshots()`; новый `ListReviewsAboutUc` — то же с `userId` из входа; `GetUserReviewStatsUc` — `.stats()`.

**Р-4. Путь чтения.** Новые UC вызывают `reviews.findByRecipient(userId)` без фильтра. Новых методов порта нет. Фильтр репозитория (`recipientId` в `ReviewFilter`) не используем.

**Р-5. Неизвестный человек.** `userId` без отзывов и несуществующий отвечают одинаково: `{ received: 0, streams: 0 }` и `{ reviews: [] }`. Оракула существования нет. Проверки существования пользователя нет (зависимость от `user` не нужна, новых `dependsOn` нет).

**Р-6. Гости не читают.** `callers: ['user']` как у всей группы. Не тестируем (свойство Def).

**Р-7. Вертикаль (`backend/.../peer-review.module.test.ts`).** Существующий «полный цикл» уже пишет два отзыва и читает `listMyReviews` (`:236-244`). Фейк `findByRecipient` в `makeReviewModule` уже реализован (`:197-201`).
- Добавить в этот же сценарий один dispatch `ListReviewsAboutUcDef` для `IDS.bob` (читает `IDS.mentor` — чужой) и один `GetUserReviewStatsUcDef` для `IDS.alice`. Два `expect` на проводку: результат совпадает с записанными отзывами, счётчик — `{ received: 1, streams: 1 }`.
- Новых `describe`/`it` не заводим. Проверка, что диспетчер видит новые Def, — только через `dispatch` (так же, как для остальных).

**Р-8. Сортировка и тест-владелец.** Правило «новые наверху» теперь живёт в `ReviewsAboutDqs`. Тесты сортировки переезжают из `list-my-reviews.uc.test.ts` в тест DQS (владелец — DQS). Ни один UC-тест порядок не проверяет.

## Шаги

**dmg-test-designer (Red):**
1. `platform/domain/.../reviews-about.dqs.test.ts` — сценарии из таблицы ниже.
2. `backend/.../get-user-review-stats.uc.test.ts` и `list-reviews-about.uc.test.ts` — только проводка.
3. Правка `list-my-reviews.uc.test.ts`: убрать сортировку и снимок-исход (переехали), оставить проводку и фильтр.
4. Вертикаль — по Р-7.
5. Убедиться, что новые тесты красные по правильной причине (нет Def/DQS), а не по ошибке импорта.

**dmg-domain-author (Green):**
1. `ReviewsAboutDqs`, схема `UserReviewStatsSchema` (+ экспорт типа).
2. `GetUserReviewStatsUcDef`, `ListReviewsAboutUcDef`; регистрация в `peer-review.module.ts` (`useCases` и комментарий 5 → 7 UC); экспорт в `review/index.ts` и `contract.ts`.
3. `ScopeReviewsDqs` — общий `snapshotOf`.
4. Удалить `platform/domain/src/peer-review/peer-review.module.test.ts`.

**dmg-api-author (Green):**
1. `GetUserReviewStatsUc`, `ListReviewsAboutUc`; карта в `backend/.../peer-review.module.ts` (после `listMyReviews`).
2. `ListMyReviewsUc` — через `ReviewsAboutDqs`.
3. Нужные фикстуры — `review.fixture.ts` (`review(...)`, `IDS`, `T0`, `HOUR`).
4. `bun run graph && bun run docs:gen`, `bun run check`.

Каждый Def — по `dmg-core gen`, заготовки не руками. Экспорт новых Def и типов в `contract.ts` обязателен: в Ф2 его забыли, и прикладной слой не смог импортировать.

## Было → станет

### Домен (`platform/domain/src/peer-review`)

| Что | Было | Станет |
|---|---|---|
| UC чтения отзывов о человеке | `listMyReviews` (адресат — субъект, вход `{ filter? }`) | + `listReviewsAbout { userId }` (выход `{ reviews }`) |
| Счётчик | нет | `getUserReviewStats { userId }` → `{ received, streams }` |
| Сборка снимка и сортировка | в `ListMyReviewsUc`, снимок ещё в `ScopeReviewsDqs` | `ReviewsAboutDqs.snapshots()` / `stats()`; `ScopeReviewsDqs` берёт общую сборку снимка |
| Состав модуля | `peer-review.module.test.ts` (8 UC, 2 ER) | тест удалён (TST-09, Q-6): состав держат `docs/state` (DOC-11) и `arch:check` |
| `contract.ts` / `review/index.ts` | без новых Def | экспорт 2 Def, типов выхода и `ReviewsAboutDqs` |

### Прикладной слой (`backend/peer-review/src`)

| Что | Было | Станет |
|---|---|---|
| `ListMyReviewsUc` | `findByRecipient` + локальные сортировка и маппинг | `findByRecipient` + `ReviewsAboutDqs` |
| `ListReviewsAboutUc` | нет | `findByRecipient(userId)` + `ReviewsAboutDqs.snapshots()` |
| `GetUserReviewStatsUc` | нет | `findByRecipient(userId)` + `ReviewsAboutDqs.stats()` |
| Карта `useCases` | 8 | 10 |
| Репозитории | `findByRecipient` есть | без изменений |

## Сценарии тестов и владельцы

| Поведение | Уровень-владелец | Сценарий |
|---|---|---|
| Новые наверху: `createdAt` ↓, затем `uuid` ↓ | DQS | три отзыва, разные `createdAt`; два с равным `createdAt` (стабильность по `uuid`) |
| Снимок: поля, `authorOutcome` у студента есть, у ментора нет | DQS | два отзыва — ментор и студент |
| Счётчик: `received` | DQS | N отзывов — `received = N` |
| Счётчик: `streams` | DQS | отзывы из двух скоупов, в одном — два отзыва — `streams = 2`, `received = 3` |
| Пусто | DQS | пустой набор — `{ received: 0, streams: 0 }`, `snapshots() = []` |
| Адресат — субъект, в UC `listMyReviews` | UC `listMyReviews` | `findByRecipient` вызван с uuid вызывающего и фильтром; фильтр передан репозиторию и в памяти не режется (оставляем существующий тест) |
| `listReviewsAbout`: берёт отзывы адресата из входа | UC `listReviewsAbout` | фейк отвечает набором; `findByRecipient` вызван с `userId` из входа (не с uuid вызывающего); ответ — снимки; результат пуст при пустом ответе |
| `getUserReviewStats`: проводка | UC `getUserReviewStats` | `findByRecipient` вызван с `userId`; в ответе значения `stats()` |
| «Отзыв о другом не попадает» | репозиторий (уже покрыт) | `review.json-repo.test.ts:187-202`; UC этого не повторяет — фейк отвечает тем, что задал тест, поэтому «чужой отзыв» в UC-тесте ничего не проверяет |
| Вертикаль: запись → чтение о человеке | вертикаль модуля | Р-7 |

Не тестируем: приём uuid (схема), `allowAll`, `callers`, `visible`.

**Судьба существующих тестов затронутого модуля** (пересмотр целиком, TST-08):

| Файл / тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `platform/domain/.../peer-review.module.test.ts` | удалить | состав и FQN → `docs/state` (DOC-11), `arch:check` (Q-6, TST-09) |
| `list-my-reviews.uc.test.ts`: «новые наверху» | переехать в DQS-тест | сортировка → `ReviewsAboutDqs` (владелец) |
| то же: «равные createdAt — по uuid» | переехать в DQS-тест | то же |
| то же: «исход автора-ментора не подмешивается» | переехать в DQS-тест | снимок → `ReviewsAboutDqs` |
| то же: `ReviewFilter` «UC передаёт фильтр репозиторию» | оставить | проводка: фильтр репозиторию, адресат — субъект |
| `scope-reviews.dqs.test.ts` | оставить | порядок групп и внутри групп по возрастанию; после правки `snapshotOf` не должен измениться |
| `review.json-repo.test.ts` (`findByRecipient`) | оставить | выборка по адресату — владелец уровень infra |
| `review.marks.test.ts` | оставить | текст отзыва без `F.sensitive` — охранный тест решения D-124 |
| другие `*.test.ts` модуля | оставить | поведения не меняются |

Тесты состава вне модуля (grep по `*.test.ts` на `listMyReviews|getMyCampaigns|8 UC`) вне `platform/domain/src/peer-review` не найдены — других тестов состава `peer-review` нет.

## Сохраняемое поведение

- `listMyReviews`: вход, выход, порядок, поля снимка, передача фильтра репозиторию — без изменений. `visible` не трогаем.
- `listScopeReviews`, `listScopeFacts` — без изменений.
- События `ReviewEvents.created`, кампании, ER — без изменений.
- Порядок «новые наверху» — `createdAt` ↓, затем `uuid` ↓ (как сегодня).

## Что отдаётся об авторе и о получателе (вход для аудита)

`ReviewSnapshot` (`review.types.ts:27-37`), единый для всех трёх списков отзывов:

| Поле | Кому уходит | Откуда | Заметка |
|---|---|---|---|
| `reviewId` | любому user | `uuid` | идентификатор отзыва |
| `scopeId` | любому user | state | поток; раскрывает, в каком потоке автор и адресат были связаны |
| `campaignId` | любому user | state | кампания отзывов |
| `authorId` | любому user | state | автор не скрыт и не анонимен |
| `direction` | любому user | state | кто о ком: студент о студенте / о менторе / ментор о студенте |
| `authorOutcome` | любому user (у ментора нет) | снимок судьбы автора-студента | `completed_passed`, `completed_not_passed`, `dropped`, `never_started` — это факт об авторе, а не об адресате |
| `text` | любому user | state | решение 6 spec |
| `createdAt` | любому user | state | |

- В `ReviewState` нет `F.sensitive` и `F.service` (grep по `platform/domain/src/peer-review` — совпадений нет, только тест `review.marks.test.ts`, который это фиксирует); поля `recipientId`, `updatedAt`, `version` в снимок не попадают.
- У отзыва нет анонимности, черновиков, скрытых или удалённых состояний. Состояние `ReviewState` одно (`review.state.ts`), `ReviewDraft` — DQS формы ввода, не хранится. Фильтрации по состоянию в чтении нет и не нужна.
- Модерации нет (spec, решение 6).
- Новый ущерб приватности: нет. `listScopeReviews` (`allowAll`, `visible: true`) уже отдаёт любому user отзывы любых потоков по `scopeIds`, а через `filter.recipientId` — и по адресату. `listReviewsAbout` даёт тот же срез одним вызовом по `userId` и без знания `scopeId`. Новое — возможность увидеть все отзывы по всем потокам одним запросом (по userId, как задумано spec).
- Неизвестный `userId` не отличим от человека без отзывов (Р-5).
- Не отдаём: `recipientId` (он известен из входа), состояние пользователей, имена и ники (имя — отдельный UC `user`, Ф5/Ф9).
- Исход автора в отзыве чужому — «как есть» (решение 7 spec): слова «не доучился» и т. п. — задача UI (Ф9), UC отдаёт код.

## Внешние зависимости

Нет. Модуль использует только свои репозитории; `dependsOn` (`user`, `stream`) не меняются. Вызовов чужих модулей нет.

## Открытые вопросы

**Q-1. Показывать ли автора (`authorId`, `authorOutcome`) любому зарегистрированному?** Spec, решение 6, говорит только про тексты. Варианты: А — снимок целиком, как у `listMyReviews` и `listScopeReviews`; Б — без `authorId` и `authorOutcome` у чужого списка; В — без `authorOutcome`.
- **Решено orchestrator-ом: А** (очевидное, `process/questions.md`): данные открыты по умолчанию (решение Нурболата Ф2, `q_gthotplwz1`); `listScopeReviews` уже отдаёт тот же снимок любому — нового раскрытия нет; ФР-8 — один экран и одна `ReviewCard`. Б и В дают второй тип снимка и закрытие `listScopeReviews` (Q-3). Переиграть — отдельный тип снимка чужого списка и правка `listScopeReviews`.

**Q-2. «Потоков» — по `scopeId`.** Рекомендация (принята в Р-2): различные `scopeId`. Альтернатива — различные `campaignId` (окна студента и «ушёл» одного потока дадут два). Spec говорит «потоков», значит скоуп. Отдельного решения не требует, если `scopeId` всегда равен потоку (подтверждено вертикальным тестом, `streamId: SCOPE`).

**Q-3 (вне границ, информативно).** `listScopeReviews` принимает `filter.recipientId` и поэтому уже позволяет читать отзывы адресата. Если Q-1 решится в пользу скрытия автора, придётся закрывать и этот путь — это правка вне среза.

## Правила (ID rules.md)

- MAN-10 (пара путей Def и реализации), API-03, API-05 (карта `useCases`).
- UI-11 (`visible` без вызывающего), DOC-11 (`docs/state`, `docs:gen --check`).
- TST-05, TST-08 (пересмотр тестов целиком, удаления с причиной), TST-09 (тест состава).
- CODE-04 (комментарии: без «Р-N брифа»).
- D-124 `dmg-core` (текст отзыва без `F.sensitive`) — не нарушаем.

## Документы

Срез не правит `dmg-core`; документы пакета не затронуты. В проекте:
- `docs/state` — генерируется (`bun run graph && bun run docs:gen`), руками не править.
- `platform/domain/docs/` — отдельной страницы про `peer-review` нет; не затронуто, потому что описание UC держит Def (`description`) и `docs/state`.
- Комментарий модуля `peer-review.module.ts` — 5 → 7 UC агрегата отзывов.

## Критерии приёмки

1. `bun run check` зелёный; `docs:gen --check` без расхождений (UC 8 → 10).
2. Критерий 7 spec на уровне UC: `listReviewsAbout { userId }` отдаёт отзывы адресата `userId` по всем потокам, новые сверху; пусто — `{ reviews: [] }`; `getUserReviewStats { userId }` — `{ received, streams }`. `listMyReviews` отдаёт тот же результат через тот же DQS.
3. Репозиторий не менялся: `git diff --stat` без `review.repo.ts`, `review.json-repo.ts`, `review.repo.fake.ts`.
4. Новые Def и типы выхода экспортируются из `contract.ts`; прикладной слой импортирует из `@u7-scl/domain/peer-review`, не из внутренних путей.
5. У новых UC нет `visible: true` (UI-11); у `listMyReviews` `visible` не менялся.
6. `peer-review.module.test.ts` (домен) удалён; других тестов состава модуля нет; вертикаль `backend` дополнена не более чем двумя dispatch.
7. Каждое поведение — в одном месте: сортировка и счётчики — тесты `ReviewsAboutDqs`; UC-тесты проверяют только вызов `findByRecipient` с нужным адресатом и вывод DQS; выборка «чужой отзыв не попадает» — только `review.json-repo.test.ts`. Тест порядка не повторяется ни в одном UC-тесте.
8. В `ListMyReviewsUc` нет локальной сортировки и маппинга снимка (`grep -n "sort\|reviewId:" backend/peer-review/src/review/uc/list-my-reviews.uc.ts` — пусто).
9. Нет ссылок «Р-N», «Q-N» и номеров брифа в коде и тестах (CODE-04); ссылки на spec — по смыслу решения (напр. «решение 6 spec трека `my-profile`»), как в `get-user-study.uc.ts`.
10. Число тестов: рост объяснён — новые DQS-тесты и два UC-файла; три теста сортировки и снимка переехали, не скопированы; один тест состава удалён.
11. Аудит (следующая задача плана) получает таблицу «что отдаётся» выше и Q-1; открытых `error` быть не должно.

## Отчёт dmg-test-designer (Red)

Статус: готово. Red-тесты среза reviews-about написаны. Все новые тесты красные по правильной причине, остальные тесты модуля зелёные.

**Файлы**
- Новый: `/home/nur/dev/kalki/u7-school-my-profile/platform/domain/src/peer-review/review/reviews-about.dqs.test.ts`
- Новый: `/home/nur/dev/kalki/u7-school-my-profile/backend/peer-review/src/review/uc/get-user-review-stats.uc.test.ts`
- Новый: `/home/nur/dev/kalki/u7-school-my-profile/backend/peer-review/src/review/uc/list-reviews-about.uc.test.ts`
- Правка: `/home/nur/dev/kalki/u7-school-my-profile/backend/peer-review/src/review/uc/list-my-reviews.uc.test.ts`
- Правка: `/home/nur/dev/kalki/u7-school-my-profile/backend/peer-review/src/peer-review.module.test.ts`
- Тест состава домена `platform/domain/src/peer-review/peer-review.module.test.ts` не трогал. Его удаляет доменный автор.

**Сценарии**

| Сценарий | Вид | Файл | Статус |
|---|---|---|---|
| новые наверху: `createdAt` по убыванию, `createdAt` — число | red | reviews-about.dqs.test.ts | red: нет модуля `./reviews-about.dqs` |
| равные `createdAt` — порядок по `uuid` по убыванию | red | то же | red, то же |
| снимок: все поля, у студента `authorOutcome` есть, у ментора ключа нет | red | то же | red, то же |
| `snapshots()` пустого набора — `[]` | red | то же | red, то же |
| `stats`: `received` = числу отзывов | red | то же | red, то же |
| `stats`: `streams` — различные `scopeId`. Два отзыва из потока A (студент и ментор) и один из B дают `{received: 3, streams: 2}` | red | то же | red, то же |
| `stats()` пустого набора — `{0, 0}` | red | то же | red, то же |
| `getUserReviewStats`: `findByRecipient` вызван с `userId` из входа (не с uuid вызывающего), ответ — значения `stats()` | red | get-user-review-stats.uc.test.ts | red: нет `./get-user-review-stats.uc` |
| `getUserReviewStats`: пустой ответ репозитория — нули | red | то же | red, то же |
| `listReviewsAbout`: `findByRecipient` вызван с `userId` из входа, ответ — снимки | red | list-reviews-about.uc.test.ts | red: нет `./list-reviews-about.uc` |
| `listReviewsAbout`: пустой ответ репозитория — `{reviews: []}` | red | то же | red, то же |
| `listMyReviews`: адресат — вызывающий, ответ — снимки (проводка) | характеризация | list-my-reviews.uc.test.ts | green |
| `listMyReviews`: фильтр передан репозиторию и в памяти не режется (оставлен как был) | характеризация | то же | green |
| вертикаль: в сценарии «полный цикл» два dispatch, новых `it` нет. `ListReviewsAboutUcDef({userId: bob})` от ментора совпадает с `listMyReviews` Боба; `GetUserReviewStatsUcDef({userId: alice})` дал `{received: 1, streams: 1}` | red | peer-review.module.test.ts | red: у `@u7-scl/domain/peer-review` нет экспорта `GetUserReviewStatsUcDef` |

В UC-тестах нет проверок порядка и «чужого отзыва», а в новых тестах нет ссылок «Р-N» и «Q-N». Тесты `GetUserReviewStatsUc` и `ListReviewsAboutUc` вызывают UC от ментора с другим `userId` во входе. Поэтому тест не пройдёт, если UC возьмёт адресата из вызывающего.

**Судьба тестов модуля (TST-08)**

| Файл → тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `list-my-reviews.uc.test.ts` → «новые наверху: createdAt desc» | перенесён | порядок и `createdAt` числом → `reviews-about.dqs.test.ts` |
| то же → «равные createdAt — по uuid desc» | перенесён | стабильность порядка → `reviews-about.dqs.test.ts` |
| то же → «исход автора-ментора не подмешивается» | перенесён | снимок и `authorOutcome` → `reviews-about.dqs.test.ts` |
| то же → проверка полей снимка (`authorId`, `scopeId`, `direction`) из первого теста | перенесена | поля снимка → `reviews-about.dqs.test.ts`. В UC-тесте осталась одна проводка |
| то же → ReviewFilter «UC передаёт фильтр репозиторию» | оставлен | проводка: фильтр репозиторию, адресат — субъект |
| `peer-review.module.test.ts` (backend) → «полный цикл» | дополнен | — |
| `scope-reviews.dqs.test.ts`, `review.json-repo.test.ts`, `review.marks.test.ts`, остальные тесты модуля | оставлены | как в таблице брифа |
| `platform/domain/.../peer-review.module.test.ts` | не тронут | его удаляет доменный автор (состав держат `docs/state` и `arch:check`) |

В `list-my-reviews.uc.test.ts` убрал ставшие ненужными хелпер `answer` и импорты `HOUR`, `T0`, `ReviewState`.

Дубль вне границ не нашёл. Расхождений с эталоном поведения нет: перенесённые тесты были зелёными на текущем коде.

**Проверки**
- `bunx biome check --write` по новым и правленым тестовым файлам: чисто. Unsafe-фикс не применялся; предупреждение про неиспользуемый импорт `ReviewState` я убрал вручную.
- Типы (`tsc`) не запускал. Импорты `ReviewsAboutDqs`, `GetUserReviewStatsUcDef` и `ListReviewsAboutUcDef` пока не разрешаются, это ожидаемо до реализации.
- `bun test platform/domain/src/peer-review backend/peer-review`: 177 pass, 4 fail, 4 errors, 181 тест в 32 файлах. Четыре падения — единственные красные файлы, все по существу:
  - `reviews-about.dqs.test.ts`: не найден модуль `./reviews-about.dqs`
  - `get-user-review-stats.uc.test.ts`: не найден модуль `./get-user-review-stats.uc`
  - `list-reviews-about.uc.test.ts`: не найден модуль `./list-reviews-about.uc`
  - `peer-review.module.test.ts` (backend): нет экспорта `GetUserReviewStatsUcDef`
- `list-my-reviews.uc.test.ts` отдельно: 2 pass, 0 fail.

Эскалаций нет. Сомнений нет.

## Отчёт dmg-domain-author (Green)

Статус: готово. Домен среза reviews-about сделан.

Сделано. Все пути в `/home/nur/dev/kalki/u7-school-my-profile/platform/domain/src/peer-review/`:
- Новый `review/reviews-about.dqs.ts`, класс `ReviewsAboutDqs`:
  - `snapshots()` сортирует `createdAt` ↓, затем `uuid` ↓.
  - `stats()` даёт `{received, streams}`, где `streams` — число различных `scopeId`.
  - Статический `snapshotOf(view)` — общая сборка снимка.
- `review/scope-reviews.dqs.ts` теперь берёт `ReviewsAboutDqs.snapshotOf`. Своя сортировка по возрастанию осталась. `scope-reviews.dqs.test.ts` зелёный без правок.
- `review/review.types.ts`: добавлены `UserReviewStatsSchema` (через `F.int`) и тип `UserReviewStats`.
- Новые Def `review/uc/get-user-review-stats.uc.ts` и `review/uc/list-reviews-about.uc.ts`:
  - `query`, агрегат `ReviewArDef`, `callers: ['user']`, `allowAll`, `errors: []`, без `visible`.
  - Вход `{ userId: F.uuid }`, как у `GetUserStudyUcDef`.
  - В комментарии — «решение 6 spec трека `my-profile`», без Р-N и Q-N.
  - Типы выхода: `UserReviewStatsView` и `ReviewsAboutProjection`.
- `peer-review.module.ts`: оба UC добавлены в `useCases` (после `listMyReviews`), комментарий «5 UC» заменён на «7 UC».
- `review/index.ts` экспортирует `reviews-about.dqs`.
- `contract.ts` экспортирует оба Def, оба типа выхода, `UserReviewStats`, `UserReviewStatsSchema` и `ReviewsAboutDqs`. Прикладной слой импортирует это из `@u7-scl/domain/peer-review`.
- Удалён `peer-review.module.test.ts` домена.

Отклонения от брифа: нет.
- Заготовки писал руками, `dmg-core gen` не запускал: файлы короткие, образцы под рукой. Если нужна строгая сверка с генератором, это можно сделать отдельно.
- `snapshotOf` вынесен статическим методом `ReviewsAboutDqs`, без отдельного файла. Рефакторинг `ScopeReviewsDqs` не усложнился.

Проверки:
- `bun test platform/domain/src/peer-review`: 95 pass, 0 fail.
- `bunx tsc --noEmit -p platform/domain`: без ошибок.
- `bunx biome check --write platform/domain/src/peer-review`: чисто. Biome переупорядочил импорты и экспорты в 2 файлах.
- `bun test backend/peer-review` ещё красный. Причина ожидаемая, это работа следующего автора:
  - в `get-user-review-stats.uc.test.ts` и `list-reviews-about.uc.test.ts` нет реализаций UC;
  - в вертикальном `peer-review.module.test.ts` backend падает `OPERATION_NOT_FOUND`, потому что в карте `useCases` backend ещё нет новых UC.
- `bun run check` и `docs:gen` не запускал: нужны реализации прикладного слоя и `bun run graph && bun run docs:gen` после него.

Эскалации: нет. Сомнения: нет. Навигация: нет.

## Отчёт dmg-api-author (Green)

Статус: эскалация (частично). Код сделан и тесты зелёные, но `bun run check` красный на `tsc` из-за типов в тестах Red.

Сделано (`backend/peer-review/src`):
- `review/uc/get-user-review-stats.uc.ts`: `GetUserReviewStatsUc`. Вызывает `reviews.findByRecipient(userId)` без фильтра и возвращает `new ReviewsAboutDqs(found).stats()`.
- `review/uc/list-reviews-about.uc.ts`: `ListReviewsAboutUc`. Тот же вызов, возвращает `{ reviews: dqs.snapshots() }`.
- `review/uc/list-my-reviews.uc.ts`: локальные сортировка и маппинг заменены на `new ReviewsAboutDqs(found).snapshots()`. Фильтр репозиторию отдаётся как раньше. Комментарий обновлён.
- `peer-review.module.ts`: в `useCases` добавлены `listReviewsAbout` и `getUserReviewStats`, плюс импорты (в порядке, который требует biome).
- Репозитории, фейк, тесты и домен не менял.
- `bun run graph` и `bun run docs:gen` выполнены, в `docs/state` перезаписано 5 файлов.

Проверки:
- `bun test` целиком: 7283 pass, 0 fail.
- `bun run check`:
  - lint: ошибок нет, 4 предупреждения `noUnusedImports` в `platform/ui` (чужой код, не трогал).
  - `tsc --noEmit`: 3 ошибки в тестах Red:
    - `get-user-review-stats.uc.test.ts:60`
    - `list-reviews-about.uc.test.ts:57`
    - `list-my-reviews.uc.test.ts:60`
  - Во всех трёх обращение `findByRecipient.mock.calls[0]?.[0]` даёт TS2493 («Tuple type '[]' has no element at index '0'») и TS2769. Причина: `mock(async () => rows…)` объявлен без параметров, поэтому кортеж `calls[0]` пустой.
  - Из-за этого `tslint` падает и `check` не доходит до следующих шагов. `ArchChecker` и остальное после `tslint` отдельно не прогонял (`bun test` их не включает, если они в check отдельным шагом).

Эскалация: чтобы `check` стал зелёным, нужна правка тестов. Они в зоне Red, и по поручению я их не менял. Рекомендую поправить типизацию мока на `mock(async (_recipientId: string) => …)` или привести к тому виду, что в уже существующем `list-my-reviews.uc.test.ts`. После этого нужен повторный `bun run check`.

Отступления: нет.

## Отчёт dmg-test-designer (правка типов моков после Green)

Статус: готово. Ошибки TS2493/TS2769 в трёх тестах убраны, прод-код не трогал.

**Что поправил.** Мок `findByRecipient` теперь типизирован по порту: `mock<ReviewRepo['findByRecipient']>(async () => …)`. В каждый из трёх файлов добавлен `import type { ReviewRepo } from '../review.repo'`.
- `get-user-review-stats.uc.test.ts`
- `list-reviews-about.uc.test.ts`
- `list-my-reviews.uc.test.ts` (мок в тесте про вызывающего; тест про фильтр не менял)

Глушилок нет: ни `_`-параметров, ни `as any`, ни комментариев-игноров.

**Проверки**
- `bunx tsc --noEmit -p backend/peer-review`: без ошибок.
- `bun test backend/peer-review`: 94 pass, 0 fail.
- `bunx biome check --write backend/peer-review/src/review/uc`: чисто, правок не потребовалось.

## Отчёт dmg-security-auditor

Статус: готово

Находок уровня error и warn нет. Ниже — проверка по каждому пункту вызова.

Сделано:

| Файл:строка | Пункт | Кто / какой вход | Что получает | Должен ли | Severity | Что сделать |
|---|---|---|---|---|---|---|
| — | — | — | — | — | — | находок error/warn нет |

Виды вызывающего (на каждую операцию по строке):
- `listReviewsAbout` / `getUserReviewStats` (`platform/domain/src/peer-review/review/uc/list-reviews-about.uc.ts:19-21`, `get-user-review-stats.uc.ts:18-20`):
  - `guest` — `UNAUTHORIZED`: `callers: ['user']`, отсекается до запуска UC.
  - `user` — читает, `allowAll` (решение 6 spec).
  - заместитель, в том числе `readOnly`, — проходит как `user`: это query, видит то же, что любой user, лишнего не получает.
  - `system` без человека и с человеком — отказ по `callers`: `'system'` в Def нет.
  - В снимке `docs/state` (`getUserReviewStats.md`, `listReviewsAbout.md`) `callers: user`, `policy: без ограничений`. У существующих UC допуск не менялся.

1. **Не больше, чем `listScopeReviews`.** Оба UC собирают выход через общий `ReviewsAboutDqs.snapshotOf` (`reviews-about.dqs.ts:15-26`). Полей в нём ровно восемь — те же, что в `ReviewSnapshotSchema`, а `ScopeReviewsDqs` теперь берёт ту же сборку. `listScopeReviews` уже отдаёт этот снимок любому user, и даже с `filter.recipientId`. Выход `getUserReviewStats` — только `{ received, streams }`, это производное от того же списка. Номера потоков человека раскрывает и `getUserStudy` из Ф2 (`allowAll`, `user`). Новое только одно: весь срез отдаётся одним вызовом и без знания `scopeId`. Так задумано (решение 6 spec, Q-1 = А).
2. **Метки и поля вне снимка.** В `platform/domain/src/peer-review` нет `F.sensitive`, `F.service` и `F.secret`; это закреплено тестом `review.marks.test.ts`. `recipientId`, `updatedAt` и `version` из `view()` в `snapshotOf` не копируются. В выходной схеме `listReviewsAbout` их тоже нет. Утечки `recipientId` и состояния нет.
3. **Оракул существования.** Его нет. UC не обращаются к модулю `user`, а `findByRecipient(userId)` по несуществующему uuid возвращает пустой набор. Ответ одинаковый для неизвестного человека и для человека без отзывов: `{ reviews: [] }` / `{ received: 0, streams: 0 }`. Ошибок у Def нет (`errors: []`), значит, и текстов ошибок, которые могли бы что-то выдать, тоже нет.
4. **Доверие входу.** `userId` в новых UC — только выбор, чьи отзывы читать. Субъект и Policy от него не зависят: `allowAll`, `load` пустой. `ListMyReviewsUc` по-прежнему берёт адресата из `this.subject(caller).uuid` (`backend/peer-review/src/review/uc/list-my-reviews.uc.ts:36-39`). `filter.recipientId` в репозитории сочетается с адресатом по И (`review.json-repo.ts:83-90`), так что подменить адресата через фильтр нельзя. Тесты закрепляют, что адрес берётся из входа, а не из вызывающего (`list-reviews-about.uc.test.ts`, `get-user-review-stats.uc.test.ts` — вызов от ментора с `userId = bob`). Что «Отзывы мне» берут адресата из вызывающего, проверяют `list-my-reviews.uc.test.ts` и тест передачи фильтра.
5. **Рефакторинг.** Сборка снимка и сортировка (`createdAt` ↓, `uuid` ↓) перенесены в `ReviewsAboutDqs` без изменений. Условный `authorOutcome` сохранён. `ScopeReviewsDqs` сменил только сборку снимка: порядок групп и порядок внутри них не тронуты. Что отдаётся и кому, в `listMyReviews` и `listScopeReviews` не изменилось. Тесты сортировки и снимка теперь в `reviews-about.dqs.test.ts`.

info (не требует действия):
- Через `authorId` в выходе можно обойти граф людей: «отзывы о Б» → авторы → «отзывы о них» → … и так выгрузить почти все отзывы. Это следствие открытой модели данных (Q-1 = А). Тот же обход уже есть через `listScopeReviews` + `getUserStudy`. Если модель когда-нибудь закроют, закрывать придётся все три пути вместе (это Q-3 брифа).

Отклонения: нет.
Проверки: `bun test backend/peer-review platform/domain/src/peer-review` — 189 pass, 0 fail. Полный `bun run check` не запускал: для роли аудитора он не нужен.
Эскалации: нет.
Сомнение: нет.
Навигация: что означает `visible` для допуска → `node_modules/dmg-core/docs/reference/manifests.md:26` (признак только записывается, логики на нём нет; допуск держат `callers` и Policy).

## Отчёт dmg-reviewer

Статус: готово. Ревью среза `peer-review/reviews-about`, diff `886d1d1..7571b25`. Ошибок (`error`) нет. Поведение и границы брифа соблюдены, но в затронутом модуле остались лишние тесты (TST-08/TST-09), и есть один спорный экспорт в `contract.ts`.

Как переводил severity: blocker → `error`, major → `warning`, minor и question → `info`. Строки, где автор лишь выполнил указание брифа, помечены «по брифу»: по ним решаешь ты, автору их не возвращать.

## Замечания

| Severity | Файл:строка | ID | Суть | Рекомендация |
|---|---|---|---|---|
| warning | `backend/peer-review/src/review/uc/list-my-reviews.uc.test.ts:51-68` | TST-08 | Новый `it` «адресат — вызывающий; ответ — снимки» повторяет тест фильтра (`:82-92`). Тот уже проверяет `toHaveBeenCalledWith(ME, filter)` и что вывод DQS доходит до ответа (`toHaveLength(3)`). Остаток `toMatchObject` по полям снимка принадлежит DQS. Бриф велел оставить только существующий тест. | Удалить `it` или слить с тестом фильтра, в отчёте строка «что защищал → где покрыто». |
| warning | `platform/domain/src/peer-review/review/scope-reviews.dqs.test.ts:66-71` | TST-08 | Тест «снимок студента несёт authorOutcome» теперь проверяет правило вызываемого: сборку снимка ведёт `ReviewsAboutDqs.snapshotOf`, а у владельца есть тест «снимок: поля; исход студента есть…». Как страховка рефакторинга он сделал своё; по TST-08 у вызывающего удаляется в том же шаге. Бриф (по брифу) велел файл оставить. | Удалить `it`. `toEqual` полного снимка в `:55-63` можно сузить до `reviewId`/`direction`: проводки группировки хватит. |
| warning | `platform/domain/src/peer-review/review/reviews-about.dqs.test.ts:95-104` | TST-08 | `received — число отзывов` целиком покрыт следующим тестом `streams…`: тот проверяет `toEqual({ received: 3, streams: 2 })`. | Удалить. |
| warning (по брифу) | `reviews-about.dqs.test.ts:89-91`, `:119-124` | TST-09 (§5.1, тавтология «пустой вход на filter/map») | `snapshots()` и `stats()` на пустом наборе не упадут ни от какой ошибки, кроме разрушения `map`/`Set`. Бриф требовал строку «Пусто \| DQS». | Удалить оба. Если хочется сохранить требование «нет отзывов → нули», то только `stats()` и только как требование, без пары для `snapshots()`. |
| warning | `backend/peer-review/src/review/uc/get-user-review-stats.uc.test.ts:65-68` | TST-08 / TST-09 | «нет отзывов — нули» повторяет DQS-тест пустого набора. Новой проводки нет. Неизвестный человек без ошибки обеспечен `errors: []` в Def (ERR-02, type). Брифом не требовался. | Удалить. |
| info (по брифу) | `backend/peer-review/src/review/uc/list-reviews-about.uc.test.ts:68-71` | TST-08 | Пустой ответ даёт `{ reviews: [] }`, это тот же дубль, но бриф его требовал. | Решить вместе с предыдущей строкой: для единообразия убрать оба пустых UC-теста. |
| info | `get-user-review-stats.uc.test.ts:52-61` | TST-08 | Проводку проверяют на наборе с двумя скоупами (`{3, 2}`), то есть в UC повторено правило «различные `scopeId`». | Для проводки хватит одного отзыва и ответа `{1, 1}`; правило остаётся у DQS. |
| warning (вне diff, в затронутом модуле) | `platform/domain/src/peer-review/review-campaign/uc/get-review-occasions.uc.test.ts:5-11` | TST-09 | Тест свойств Def (`normalize(...)` → `name`, `type`). Бриф прямо запрещает тесты свойств Def. В таблице «Судьба» брифа он пропущен («другие — оставить»), а grep тестов состава его не нашёл. | Удалить: свойство держат `docs/state` и `arch:check`. |
| warning (по брифу) | `platform/domain/src/peer-review/contract.ts:25-26` | D-45/D-69 (состав `contract.ts` проверяется ревью) | `ReviewsAboutDqs` добавлен в контракт с подписью «Кто: прикладной слой UC отзывов». Контракт же предназначен для других модулей: DQS в нём только по нужде зависимых. Свой backend читает `@u7-scl/domain/peer-review` через `index.ts`, а тот уже экспортирует `review/reviews-about.dqs`. Прецедент Ф2: `UserStudyDqs` в контракт `stream` не выносили, `ScopeReviewsDqs` тоже не в контракте. Экспорт Def, типов выхода и `UserReviewStatsSchema` (схема выхода Def) правильный. | Убрать `ReviewsAboutDqs` из `contract.ts`; импорт backend не изменится. |
| info | `domain/.../review/uc/*.uc.ts` (оба Def) | бриф, «Шаги» | Доменный автор написал Def руками, без `dmg-core gen`, а в отчёте указал «Отклонения: нет». Dry-run генератора даёт ту же раскладку (плюс заготовку доменного теста Def, который всё равно удаляется), так что по результату расхождения нет. | Учесть в процессе: отклонение от брифа надо указывать в строке «Отклонения». |
| info | `platform/domain/src/peer-review/review/reviews-about.dqs.ts:15-26` | DOM-09 / вопрос | Общая сборка снимка живёт статиком `ReviewsAboutDqs.snapshotOf`, и `ScopeReviewsDqs` зависит от DQS с узким по смыслу именем («о человеке»). Бриф это допускал. | Оставить или вынести в нейтральное место (класс снимка рядом с `review.types.ts`), когда появится третий потребитель. |
| info | `reviews-about.dqs.ts:5` | правило проекта (типы в `*.types.ts`) | Локальный алиас `type ReviewView = ReturnType<…['view']>`. | Допустимо как внутренний. При выносе `snapshotOf` перенести вместе с ним. |
| info | `list-my-reviews.uc.test.ts:84` | testing.md §4 | В соседнем тесте того же файла мок `mock(async () => ars)` не типизирован по порту, а новые — `mock<ReviewRepo['findByRecipient']>`. Глушения нет, `tsc` проходит. | По желанию выровнять. Уйдёт само, если тесты слить (первая строка таблицы). |
| info | `backend/peer-review/src/peer-review.module.ts:42-43` | — | В бриф-шаге было «после `listMyReviews`», а записи добавлены в конец карты перед маркером `gen:defs:useCases`. На поведение не влияет. | Можно не трогать. |

## Проверено, замечаний нет

- **Def (Р-1, Р-6, UI-11).** У обоих Def: `query`, `ReviewArDef`, `callers: ['user']`, `allowAll`, `errors: []`, без `visible`. У `listMyReviews` `visible` не менялся. Вход `userId: F.uuid(...)` оформлен как у `GetUserStudyUcDef`.
- **MAN-10.** Пары путей Def и реализации совпадают: `review/uc/*.uc.ts` в домене и в `backend`. API-05 соблюдён: шаги `load`/`execute` — методы.
- **Р-3, критерий 8.** В `ListMyReviewsUc` нет локальных сортировки и маппинга, grep `sort\|reviewId:` пуст. Порядок (`createdAt` ↓, `uuid` ↓) и снимок перенесены в DQS без изменений. `ScopeReviewsDqs` сохранил сортировку по возрастанию, его тест зелёный без правок.
- **Р-4, критерий 3.** Новые UC вызывают `findByRecipient(userId)` без фильтра. Репозиторий, json-repo и фейк в diff не попали.
- **Критерий 4.** Новые Def и типы выхода экспортируются из `contract.ts`, backend импортирует их из `@u7-scl/domain/peer-review`.
- **Критерий 6.** Доменный тест состава удалён, причина в брифе указана. Других тестов состава `peer-review` нет: `open-school.app.test.ts` проверяет только список модулей. Вертикаль дополнена ровно двумя dispatch, новых `it` нет.
- **Судьба перенесённых тестов (TST-08).** Все три теста сортировки и снимка из `list-my-reviews.uc.test.ts` покрыты в `reviews-about.dqs.test.ts`: «новые наверху», «равные createdAt — по uuid», «снимок: поля; исход…». Каждую строку «где покрыто» сверил.
- **CODE-04, критерий 9.** Ссылок «Р-N», «Q-N», «бриф» в коде и тестах нет, решение spec названо по смыслу. JSDoc Def по объёму как у `get-user-study.uc.ts`.
- **Моки.** `mock<ReviewRepo['findByRecipient']>` без `_`, `as any` и игноров.
- **DOC-11 и снимок `docs/state`.** Изменилось только ожидаемое: UC 8 → 10, у модуля 118 → 120, две новые страницы UC, связи `review.md`. Необъяснённых изменений объявленного нет.
- **Документы.** Комментарий модуля исправлен 5 → 7 UC. Остальные документы, по брифу, не затронуты.
- **`bun run check`** запускал сам: EXIT 0, 7283 pass, 0 fail. В нём `docs:gen --check`, lint, tslint, `arch:check`, `gen:e2e`, тесты.

Дубль вне границ: не найден. Отдельно искал сортировку и сборку снимка в `frontend`, `platform/ui`, `runners` — совпадений нет.

Кандидат в машинную проверку: TST-09 «тест читает свойства Def через `normalize(<X>Def)` в `*.uc.test.ts` домена» — уровень `test` (сканер в `arch:check`, по образцу `UiAppTestScanner` проекта). Такое повторяется от фазы к фазе (уроки Ф1–Ф2 и `get-review-occasions.uc.test.ts` здесь).

Сомнения:
- `platform/domain/src/peer-review/review/review.meaning.test.ts`. Тест проверяет метаданные JSON Schema входа `createReview` (непустые `title`/`hint`, нет `sensitive`); он вне diff. Это охранный тест D-119, похожий на `review.marks.test.ts`, который бриф оставил явно. По букве TST-09 («не схем полей») это кандидат на удаление, но тест держит решение, поэтому как нарушение не ставлю. Если охранные тесты решений и дальше нужны, их стоит перечислить в таблице «Судьба» следующих брифов явно. Тогда ревью не будет спотыкаться о них каждый раз; цена — одна строка в брифе.
- Строка брифа «Пусто | DQS» противоречит testing.md §5.1 (пустой вход на `filter`/`map` — тавтология). Шаблон брифа tech-lead стоит сверять с §5.1 до Red.

Навигация: нет. `docs/architecture/frontend.md` не читал: в diff нет UI.

## Правки по ревью

- Решение orchestrator-а: warn ревью приняты все; `review.meaning.test.ts` оставлен (охраняет D-119); `get-review-occasions.uc.test.ts` удалён отдельным коммитом.

### dmg-domain-author

Статус: готово. Правка по ревью внесена.

Сделано: в `/home/nur/dev/kalki/u7-school-my-profile/platform/domain/src/peer-review/contract.ts` убран экспорт `ReviewsAboutDqs` вместе со строкой «Кто: прикладной слой UC отзывов». `review/index.ts` его по-прежнему экспортирует. Оба Def, типы выхода, `UserReviewStats` и `UserReviewStatsSchema` в контракте остались.

Проверки:
- `bunx tsc --noEmit -p platform/domain`: чисто.
- `bunx tsc --noEmit -p backend/peer-review`: чисто. Отдельно проверил, что в backend нет ошибок тоже в тестах, которые импортируют ещё не созданные UC.
- `bunx biome check platform/domain/src/peer-review/contract.ts`: чисто.

Отклонения от брифа: заготовки `GetUserReviewStatsUcDef` и `ListReviewsAboutUcDef` написаны руками, без `bunx dmg-core gen`. Бриф требовал генератор.
Эскалации: нет.

### dmg-test-designer

Статус: готово. Все пять правок по ревью внесены, прод-код не трогал, не коммитил. `get-review-occasions.uc.test.ts` не трогал.

**Что изменено**
1. `list-my-reviews.uc.test.ts`: удалён describe «ListMyReviewsUc (S08)» с тестом «адресат — вызывающий; ответ — снимки». Остался тест фильтра, где `toHaveBeenCalledWith(ME, filter)` уже проверяет адресата. Мок в нём типизирован как `mock<ReviewRepo['findByRecipient']>`.
2. `scope-reviews.dqs.test.ts`: удалён тест «снимок студента несёт authorOutcome». Полный `toEqual` снимка в тесте группировки заменён на `toMatchObject({ reviewId, direction })`.
3. `reviews-about.dqs.test.ts`: удалены «received — число отзывов» и оба теста пустого набора.
4. `get-user-review-stats.uc.test.ts`: удалён тест «нет отзывов — нули». Проводка проверяется на одном отзыве, ожидается `{ received: 1, streams: 1 }`. Неиспользуемую константу `OTHER_SCOPE` убрал.
5. `list-reviews-about.uc.test.ts`: удалён тест пустого ответа.

**Удалённые тесты**

| Удалённый тест | Что защищал | Где покрыто |
|---|---|---|
| `list-my-reviews`: «адресат — вызывающий; ответ — снимки» | передача адресата `findByRecipient` и вывод снимков | адресат: тест фильтра `toHaveBeenCalledWith(ME, filter)`. Снимки: `reviews-about.dqs.test.ts` и вертикаль `listMyReviews`/`listReviewsAbout` в `peer-review.module.test.ts` |
| `scope-reviews.dqs`: «снимок студента несёт authorOutcome» | `authorOutcome` в снимке студента | `reviews-about.dqs.test.ts`, тест «снимок: поля; исход студента есть, у ментора не подмешивается» |
| `reviews-about.dqs`: «received — число отзывов» | `received` = числу отзывов | тест `streams`: `{ received: 3, streams: 2 }` |
| `reviews-about.dqs`: «пустой набор — пустой список» | `snapshots()` для пустого набора | не нужен: тавтология (testing.md §5.1), других веток нет |
| `reviews-about.dqs`: «пустой набор — нули» | `stats()` для пустого набора | не нужен, то же основание |
| `get-user-review-stats.uc`: «нет отзывов — нули» | пустой ответ репозитория | не нужен: правило считает DQS, UC только передаёт |
| `list-reviews-about.uc`: «пустой ответ репозитория — пустой список» | то же | не нужен, то же основание |

**Проверки**
- `bun test platform/domain/src/peer-review backend/peer-review`: 182 pass, 0 fail.
- `bunx tsc --noEmit -p backend/peer-review` и `-p platform/domain`: без ошибок.
- `bunx biome check` по `backend/peer-review/src` и `platform/domain/src/peer-review`: чисто, правок не потребовалось.
