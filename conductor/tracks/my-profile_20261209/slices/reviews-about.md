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
