# Решения Ф5 · peer-review
Тестов до → после: 99 → 90 (`CI=true bun test ./backend/peer-review`; без Ф3-файлов `infra/*.json-repo.test.ts` (3 `it`, не тронуты): 96 → 87; smoke 2 `it` → 2 `it`). `bun test ./backend/peer-review ./platform/domain/src/peer-review` — 147 pass, 0 fail. biome и `tsc -p backend/peer-review` чисты.

Домен и прод-код не менялись. Мёртвых экспортов нет (Б-13 не применялась).

## Мутации
Прогон: `bun test ./backend/peer-review ./platform/domain/src/peer-review`; домен мутирован под `flock`, откат копией; `git status` по `platform/domain/src/peer-review` после — чист.

| Буква | Мутация (файл: что) | Падает до (по удалённым `it`) | Падает после |
|---|---|---|---|
| A | `create-student-campaign.er.ts`: `fateKind` всегда `'completed'` | «ушёл уже есть — abandoned», «две записи» + удалённые | «ушёл уже есть — abandoned», «две записи одного человека» |
| B | там же: `fateKind` всегда `'left'` | «вернувшийся», «повтор с новым eventId» + удалённые «завершил уже есть — completed» | «вернувшийся: «ушёл» есть — completed…», «повтор с новым eventId» |
| C | там же: тернарий инвертирован | 4 теста | 4 теста (те же + «ушёл уже есть») |
| D | `student-fate.dqs.ts`: `never_started` → всегда `dropped` | «abandoned, субъект никогда не начинал → never_started» | домен `StudentFateDqs.forAbandoned > субъект никогда не начинал…`; backend «две записи одного человека» |
| L | `student-fate.dqs.ts`: участники включают `abandoned` | «вернувшийся» (`not.toContain(DROP/NEVER)`) | домен `StudentFateDqs.forCompleted > участники…`; backend «вернувшийся» |
| F1 | `close-left-campaign.er.ts`: вид `'completed'` вместо `'left'` | «есть только «завершил»…», «открытая «ушёл»», «завершил и ушёл» | «открытая «ушёл»…», «завершил и ушёл одной пары…» |
| F2 | там же: вместо `streamId` — `userId` | + «другого студента или потока» | «открытая «ушёл»…», «завершил и ушёл…» |
| I | там же: убрана проверка `version !== storedVersion` | «окно уже закрыто естественно», «повтор с новым eventId» | те же 2 |
| J | `review-campaign.ar.ts`: `isFor` игнорирует субъекта | «ушёл другого студента или другого потока» | домен `ReviewCampaignAr.isFor > другой скоуп или субъект — false при любом виде` (+ Ф3 `С-4 версия совпала`) |
| K | `isFor` игнорирует скоуп | «ушёл другого студента или потока» | домен `isFor > другой скоуп или субъект…`; backend «две записи одного человека» |
| H | `review-campaign.policy.ts`: `check` = `true` | домен 1 `it`; backend `get-campaign-recipients` — **0** (мёртвая ветка UC, см. «Сомнения») | домен `ReviewCampaignPolicy.isWindowAuthor > адресуемый соученик… denied`; backend 0 |
| G1 | `review-campaign.ar.ts`: геттер `mentorId` → `subjectId` (якорь) | — | `get-campaign-recipients`: «субъект: соученик + ментор…»; smoke subscribe |
| G2 | геттер `scopeId` → `subjectId` (якорь) | — | `get-my-campaigns` (3 `it`), `create-review`: «субъект пишет ментору…»; Ф3 `review-campaign.json-repo` (ключ) |
| S1 | `peer-review.module.ts`: не регистрировать ER `createStudentCampaign` | — | smoke `subscribe: student.completed…` |
| S2 | там же: `createReview: GetMyReviewUc` | — | smoke `dispatch: createReview…` (`OPERATION_NOT_FOUND`) |

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `peer-review.module.test.ts`: «вертикаль: student.completed → кампания → getMyCampaigns / getCampaignRecipients» | Б-5, Б-23 | цепочка ER + 2 UC на фейках, `Bun.sleep`/`waitUntil` | доставка события — новый smoke «subscribe» (S1); `getMyCampaigns`/`getCampaignRecipients` — `get-my-campaigns.uc.test.ts`, `get-campaign-recipients.uc.test.ts`; создание — `create-student-campaign.er.test.ts` |
| `peer-review.module.test.ts`: «полный цикл: отзывы пишутся и читаются через dispatch» | Б-5 | цепочка `createReview` → 5 UC чтения | команда — smoke «dispatch» (S2); чтения — тесты UC (`list-scope-reviews`, `list-my-reviews`, `list-scope-facts`, `get-my-review`, `get-my-campaigns`); направление `mentor_student/student_student` — `review-draft.dqs.test.ts` домена |
| `get-campaign-recipients.uc.test.ts`: `it.each` строка «посторонний» (`IDS.stranger`) | Б-1 | `ACCESS_DENIED` не автору окна | `it` «адресуемый соученик» тут же (оставлен единственным denied); домен `ReviewCampaignPolicy.isWindowAuthor > адресуемый соученик…` (H) — тот же путь `authorRoleOf === undefined` |
| `create-student-campaign.er.test.ts`: «abandoned, субъект никогда не начинал → never_started» | Б-1 (ветка DCS) | `forAbandoned` → `never_started` | домен `student-fate.dqs.test.ts`: «субъект никогда не начинал (neverStarted) → never_started» (D); сквозная проводка — «две записи одного человека» (`never_started` в потоке B, D) |
| `create-student-campaign.er.test.ts`: ««завершил» уже есть — completed: Ok без записи и без события» | Б-6 | `unique` для вида `completed` | «повтор с новым eventId» (B, A: падает) + «вернувшийся» (B); `rules.unique` — домен `review-campaign.rules.test.ts` |
| `create-student-campaign.er.test.ts`: ««завершил» есть — abandoned создаёт «ушёл» (виды независимы)» | Б-6 | вид `left` не блокируется `completed` | «вернувшийся: «ушёл» есть — completed создаёт…» (обратная пара) и «две записи» (A, C); `isFor` — домен (J, K) |
| `create-student-campaign.er.test.ts`: «повторный уход после возврата и завершения — «ушёл» уже есть» | Б-6 | то же, что «ушёл уже есть» с лишним засевом | «ушёл уже есть — abandoned» (A, C) |
| `create-student-campaign.er.test.ts`: `describe subscribe`: «реагирует на student.completed и student.abandoned из шины» | Б-7 | `on` ER (объявление) | снимок `docs/state/open-school/peer-review/index.md` (`#createStudentCampaign`); доставка — smoke «subscribe» (S1) |
| `close-left-campaign.er.test.ts`: «есть только «завершил» той же пары — не трогается» | Б-6 | вид `left` в запросе | «завершил и ушёл одной пары — закрывается только «ушёл»» (F1: падает) |
| `close-left-campaign.er.test.ts`: ««ушёл» другого студента или другого потока — не трогается» | Б-1 | ключ пары в `findByFate` | аргументы ER — «открытая «ушёл»» (F2); ключ — домен `isFor: другой скоуп или субъект` (J, K) и контракт `findByFate` Ф3 |
| `close-left-campaign.er.test.ts`: `describe subscribe`: «реагирует на student.reinstated из шины» | Б-7 | `on` ER | снимок `closeLeftCampaign.md`; доставка события — smoke (S1) |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `peer-review.module.test.ts` | 2 вертикали на `ReviewRepoFake`/`ReviewCampaignRepoFake`, `waitUntil` (`setTimeout`), подмена `findActive…` → 2 smoke на `ReviewCampaignJsonRepo`/`ReviewJsonRepo` в `useTempDir`, `AwaitingBus` + `bus.delivered()`: `dispatch(createReview)` с проверкой записи новым экземпляром репозитория; `subscribe` + `student.completed` → кампания на диске. `Bun.sleep`/опрос убраны; у модуля нет Job — `runJob` нет | строка «Модуль», Б-5, Б-23 |
| `get-campaign-recipients.uc.test.ts` | `it.each` (2 строки) → один `it` «адресуемый соученик — ACCESS_DENIED…» | Б-1: матрица ролей — в Policy домена |
| `create-student-campaign.er.test.ts`: «student.completed → кампания…» | убрана `expiresAt: TEST_NOW + 7 * DAY` | Б-1: 7 суток — `ReviewCampaignAr.create` (домен, `review-campaign.ar.test.ts` «expiresAt = at + 7 суток»); ER держит `createdAt = now` |
| `create-student-campaign.er.test.ts`: «вернувшийся…» | убраны `not.toContain(DROP/NEVER)` и «прежняя кампания не пересохранена» | дубль `toMatchObject participants: [LIVE, DONE]` и `rest = []`; фильтр участников — домен (L) |
| `create-review.uc.test.ts`: «кампания не найдена» | убрана `expect(error.kind).toBe('not_found')` | урок 7: `kind` — объявление ошибки |

## Оставлено с обоснованием
- `get-campaign-recipients`: «субъект: соученик + ментор, hasMyReview» (маппинг ответа UC + якорь геттера `mentorId`), «истёкшая — daysLeft = 0» (раннее чтение окна — `daysLeft` Ar: ветка UC с `now()`), «кампания не найдена» (`load`).
- `get-my-campaigns` (6): все — свои ветки UC: слияние выборок и дедуп «одна карточка» (`own` Map), фильтр по `scopeId`/`context` (в UC, не в репозитории), прогресс по кампании (`findByCampaignAndAuthor`), `myRole`; повтор DQS `CampaignFactsDqs` нет: M/K считает домен, тут — проводка к репозиторию отзывов и к кампании. Якорь `scopeId` (G2).
- `create-review`: границы лимитов (`MIN-1`/`MAX+1` — `INPUT_VALIDATION`, `MIN`/`MAX` — запись и событие) — по брифу UC; в домене пороги не проверяются (Ф4, t1) → «Дыра домена» ниже. «Порядок окно → адресат» — требование постановки (описание Def). Первая запись, перезапись и «события нет при перезаписи» — свои ветки `execute`. Повторов `review.rules`/`review.ar`/`review.policy` в файле нет: `REVIEW_RECIPIENT_NOT_ALLOWED` и Policy отдельно не проверяются (см. «Дыры»).
- `get-my-review` (2), `list-my-reviews` (4), `list-scope-facts` (2), `list-scope-reviews` (1): ветки самих UC (сортировка `createdAt ↓, uuid ↓` — в UC, не в DQS; `authorOutcome` ментора не подмешивается; проброс фильтра репозиторию; счётчики). Повторов правил домена нет.
- `get-review-occasions.uc.test.ts` — якорь, файл не тронут.
- ER: `create-student-campaign` — «состав спрашивается по streamId», «публикует `created` с данными для UI», «состав недоступен — warn» (литерал текста лога — единственная идентификация ветки), «отказ UC состава потока — отказ реакции» (`Err` чужого UC, не исключение порта; `SERVER_INTERNAL` — лишь значение, которое отдаёт заглушка), «две записи одного человека» (ключ по скоупу, A, K), «повтор с новым eventId» (`expectIdempotentReaction`), «ушёл уже есть» (A, C), «вернувшийся» (сквозной через DCS, B, L), «забросил: пустой participants, dropped» (проводка `forAbandoned`). `close-left`: «открытая «ушёл»» (запись+нет события), «окно уже закрыто естественно» (I; Ar-граница покрывает только `at = expiresAt`, а `at > expiresAt` — только он), «кампании пары нет», «завершил и ушёл», «повтор» (I).

## Новые
| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `peer-review.module.test.ts`: «dispatch: createReview автором окна пишет отзыв на диск» | Модуль | S2 (не та операция в карте), сборка `ReviewJsonRepo` |
| `peer-review.module.test.ts`: «subscribe: student.completed на шине — кампания записана на диск» | Модуль | S1 (ER не зарегистрирован), сборка `ReviewCampaignJsonRepo` |

## Новые якоря (тесты, названные в «где покрыто»)
| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `get-campaign-recipients.uc.test.ts`: «адресуемый соученик — ACCESS_DENIED…» | удалённая строка «посторонний» (тот же файл) |
| `create-student-campaign.er.test.ts`: «две записи одного человека», «вернувшийся», «ушёл уже есть», «повтор с новым eventId» | удалённые «завершил уже есть», «завершил есть — abandoned создаёт», «повторный уход», `never_started` |
| `close-left-campaign.er.test.ts`: «завершил и ушёл одной пары», «открытая «ушёл»» | удалённые «есть только завершил», «другого студента или потока» |
| `peer-review.module.test.ts`: оба smoke | удалённые вертикали модуля |
| `platform/domain/…/student-fate.dqs.test.ts`, `review-campaign.ar.test.ts` (`isFor`, `closeWindow`), `review-campaign.policy.test.ts` | ссылки Ф5 из таблиц выше (домен — ниже по пирамиде, Ф5 их не удаляет) |

Якоря `summary.md`: `get-review-occasions.uc.test.ts` цел; мутации геттеров `mentorId` (G1) и `scopeId` (G2) по-прежнему роняют тесты в `get-campaign-recipients`, `get-my-campaigns`, `create-review` (до и после правок одинаково).

## Дыры, дубли вне границ, сомнения
- **Дыра:** `create-review.uc.test.ts` — нет ни одного denied (проводка `ReviewPolicy.isCampaignAuthor`) и нет `REVIEW_RECIPIENT_NOT_ALLOWED`: если убрать `policy` или `rules.recipientAllowed` из Def `createReview`, ни один тест backend не упадёт (порядок «окно → адресат» проверяет только `windowOpen`). Правила и Policy — в домене, но не их проводка в UC. Новых тестов шаг не добавляет.
- **Дыра домена:** пороги `ReviewTextSchema` (`minLength`/`maxLength`) — только `create-review.uc.test.ts` (4 строки границ); в домене нет (известно с Ф4, Б-18).
- **Дыра (малая):** `get-my-campaigns` «filter: по … context» — единственное значение `context` (`stream_fate`), мутация «игнорировать фильтр context» ничего не роняет; ветка проверяется только по `scopeId`.
- **Сомнение (прод-код):** `get-campaign-recipients.uc.ts`: ветка `if (myRole === undefined) return ACCESS_DENIED` — недостижима (Policy отказывает раньше) и подменяет собой Policy в тесте UC: мутация H (`check: true`) не роняет UC-тест — «единственный denied» не держит проводку Policy. Альтернатива: удалить ветку (сузить тип иначе) — тогда тест проверяет именно Policy. Выгода — тест кусает проводку; цена — правка прод-кода вне шага.
- Дубль вне границ: нет. Ф3-файлы `infra/*.json-repo.test.ts` не тронуты.
- Эскалаций нет. Замечание по процессу: scratchpad у параллельных шагов общий — сосед перезаписал `mut.sh` в корне scratchpad; мутации после этого шли из подкаталога `pr/`. Вреда не нанесено (`git status` по домену peer-review чист), но в брифе стоит указать «свой подкаталог scratchpad».
