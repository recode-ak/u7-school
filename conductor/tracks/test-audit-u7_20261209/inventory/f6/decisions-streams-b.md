# Решения Ф6 · streams B
Подкаталоги `choose-next`, `decide-enrollment-request`, `decide-group-join`, `enroll-in-stream`, `manage-stream`, `reinstate-student`, `review-alumni`, `review-outsiders`, `student-group` в `frontend/streams/logic/src/` и `frontend/streams/chat/src/`.

Тестов до → после: 468 → 244 прогонов (`CI=true bun test <каталоги>`); `it`-блоков 381 → 225; файлов 58 → 36 (удалено 22: 20 `view`, 2 `ncode`). Превью: `CI=true bun test runners/u7-bot/src/ui/open-school-bot.preview.test.ts` — 444 pass / 0 fail (один прогон во время мутации соседа показал 5 fail, через минуту — 0). `bunx biome check` по 9 подкаталогам — чисто, `tsc --noEmit -p frontend/streams/logic` и `-p frontend/streams/chat` — без ошибок. Прод-код не менялся (`git status`: только `*.test.ts`), мёртвых экспортов (Б-13) не найдено.

## Мутации
Мутация — одной командой Bash (копия → правка → прогон → откат), «до» — старые файлы из `HEAD`, положенные рядом как `_old_*.test.ts` и удалённые после прогона. Общий файл `frontend/app/src/page-window.ts` — под `flock`. Счёт — число упавших тестов файла/превью. В «Падает после» названы упавшие `it` оставленного набора.

| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| A | `choose-next/stream-next.scode.ts`: убрать `caught: stay` у `choose` | 3 (NEXT_NOT_ALLOWED ×2, NOT_COMPLETED) | 1: «NEXT_NOT_ALLOWED перехвачен: экран перечитан…» |
| B | `choose-next/next-choice-reads.ts`: `{ isLastModule: true }` → `{}` | 1 (`stream-next-chosen.scode`: «после последнего модуля курса») | 1: `stream-next.scode` «прошёл (advanced), выбора не делал…» |
| C | `next-choice-reads.ts`: убрать `\|\| place.value === undefined` | 1 (`stream-next-chosen.scode`: «место модуля неизвестно») | 1: `stream-next.scode` «место модуля неизвестно (ok(undefined))…» |
| D | `decide-group-join/group-request.scode.ts`: убрать `caught: stay` у `decide` | 3 (approve: REQUEST_NOT_PENDING, NOT_FOUND; decline: REQUEST_NOT_PENDING) | 1: «REQUEST_NOT_PENDING перехвачен (другой организатор отклонил раньше)…» |
| E | `enrollment-request.scode.ts`: убрать `caught: stay` у `decline` | 2 (REQUEST_NOT_PENDING, NOT_FOUND) | 1: «Отклонить» > «REQUEST_NOT_PENDING перехвачен…» |
| F | `review-outsiders/group-outsiders.scode.ts`: убрать `caught` | 3 (NOT_OUTSIDER, HAS_BASIS, NOT_FOUND) | 1: «NOT_OUTSIDER перехвачен…» |
| G | `frontend/app/src/page-window.ts` (flock): `Math.min(requestedPage ?? 0, pages - 1)` → `requestedPage ?? 0` | 1 (`enrollment-requests.scode`: «страница за концом — последняя») | 1: `page-window.test.ts` «номер за концом — последняя страница и её окно» |
| H | `enroll-in-stream/stream-enroll.scode.ts`: `FINISHED_THIS_STREAM` → `REQUEST_PENDING` в `ownNote` | 6 (3 исхода × blockReason и доступность) | 2: «завершил этот поток (advanced)» в данных и в доступности |
| I | `stream-enroll.scode.ts`: убрать проверку `acceptsEntry` в `busyNote` | 5 (completed и archived × 2, порядок причин) | 3: «набор закрыт (поток completed) — ENROLLMENT_CLOSED», «поток завершён (acceptsEntry false)…», «порядок причин» |
| J | `choose-next/study-outcome.ncode.ts`: `nextModuleId === undefined` → `!== undefined` | 3 | 2: «advanced, следующего модуля нет…», «advanced, следующий модуль есть…» |
| K | `manage-stream/stream-completed.view.ts`: «завершён» → «закончен» | 2 (старые `WITH_TOPIC`/`NO_TOPIC`) | превью: `streamCompleted withTopic`, `noTopic`, `long`, `markdown` |
| L | `stream-next-chosen.view.ts`: «Твой выбор:» → «Выбор:» | 2 | превью: `streamNextChosen next`, `lastModule`, `repeat`, `undecided` (+1 чужой) |
| M | `enrollment-declined.view.ts`: «отклонил» → «принял» | 1 | превью: `enrollmentDeclined declined`, `long`, `markdown` |
| N | `student-enrolled.view.ts`: «Новый студент в потоке» → «Студент в потоке» | 2 | превью: `studentEnrolled enrolled`, `noName`, `long`, `markdown` (+1 чужой) |
| O1 | `study-outcome.view.ts`: «Повторить его» → «Повторить» | 0 | превью: 1 (`studyOutcome notAdvanced`/…) |
| O2 | `study-outcome-changed.view.ts`: «напиши ментору потока.» → «напиши ментору.» | 1 | превью: 12 (все `studyOutcomeChanged`, общая строка) |
| O3 | `topic-removal-soon.view.ts`: «скоро удалится» → «скоро исчезнет» | 1 | превью: 1 (`topicRemovalSoon noDay`) |
| O4 | `student-removed.view.ts`: «Ментор снял тебя» → «Ментор убрал тебя» | 1 | превью: 1 (`studentRemoved byMentor`) |
| O5 | `program-finished.view.ts`: «пора поставить итог» → «пора ставить итог» | 2 | превью: 3 |
| O6 | `stream-topic-finished.view.ts`: «в боте» → «в чате» | 1 | превью: 3 |
| O7 | `stream-topic-welcome.view.ts`: «📅 Старт:» → «📅 Начало:» | 1 | превью: 4 |
| O8 | `study-stalled.view.ts`: «Ты не занимаешься» → «Ты не учишься» | 1 | превью: 2 (`first`, `repeat`) |
| O9 | `student-reinstated.view.ts`: «по кнопке.» → «тут.» | 0 | превью: 4 |
| O10 | `student-group-outsider.view.ts`: вторая строка | 3 | превью: 7 |
| O11 | `student-group-setup.view.ts`: «Бот сам этого сделать не может.» → «Бот не может.» | 1 | превью: 2 (`history`, `both`) |
| O12 | `group-join-request.view.ts`: вторая строка | 3 | превью: 6 |
| O13 | `alumni-review-due.view.ts`: «Реши, кто остаётся…» → «Реши.» | 1 | превью: 3 |
| O14 | `enrollment-approved.view.ts`: «можно начинать» → «можно учиться» | 1 | превью: 3 |
| O15 | `enrollment-requested.view.ts`: «Заявка в поток» → «Заявка на поток» | 2 | превью: 4 |
| O16 | `stream-enrolled.view.ts`: «Поток идёт с:» → «Поток с:» | 1 | превью: 1 (`streamEnrolled accepted`) |
| O17 | `group-outsiders.view.ts`: «Исключение выводит» → «Исключение убирает» | 2 | превью: 3 |
| O18 | `stream-enroll.view.ts`: `byRequest` → `requestPending` | 2 | превью: 5 (`runningKey`, `runningJoin`, `declined`, …) |
| O19 | `alumni-review.view.ts`: «выбор: «» → «решение: «» | 3 | превью: 4 |
| O20 | `group-request.view.ts`: «Подана:» → «Подано:» | 6 | превью: 5 (+ оставленные `group-request.view.test` «момент — по зоне школы…» — Подана: в нём тоже) |
| O21 | `stream-next.view.ts`: «Итог:» → «Результат:» | 4 | превью: 4 |
| O22 | `enrollment-requests.view.ts`: «Заявок нет» → «Пусто» | 1 | превью: 1 (`enrollmentRequests empty`) |
| P | `decide-enrollment-request/enrollment-declined.ncode.ts`: `reason` → `reason.slice(0, 3)` | 2 | 1: «название потока — из getStream, причина — из payload без изменений» |
| Q | `reinstate-student/student-reinstated.ncode.ts`: в данные прогресса добавлен `percent` | 3 | 1: «название потока и прогресс «пройдено из»…» |
| R | `manage-stream/graduate-choice.ts`: `canChooseNext` всегда `true` | — (оставленные не менялись) | 2: «модуль не пройден — canChooseNext: false», «записи в потоке нет…» |
| S | `manage-stream/program-finished.ncode.ts`: `userIds: [finished.studentId]` | 1 | 1: «имя студента и название потока — из чтений; вызовы — …» |

## Удалённые и слитые

### `choose-next`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `study-outcome.view.test.ts`: 5 `it` (advanced; последний модуль; not_advanced; unfinished; «три исхода — три разных текста») | Б-20, Б-15 | тексты четырёх исходов и поздравление «Курс пройден»; «три разных» — следствие | снимки `studyOutcome advanced`, `advancedLastModule`, `notAdvanced`, `unfinished`; мутации O1 |
| `study-outcome-changed.view.test.ts`: 3 `it` (заголовок и «было → стало»; `it.each` смысл по исходу ×3; «в конце — куда идти») | Б-20 | тексты смены итога | снимки `studyOutcomeChanged advanced`, `notAdvanced`, `unfinished`, `long`, `markdown`; O2 |
| `stream-next-chosen.view.test.ts`: 5 текстов (`next`, `lastModule`, `repeat`, `undecided`, `noChoice`) + 2 `it.each` кнопок («кнопки-ссылки нет», «Назад погашен, К потоку остаётся») | Б-20, Б-15 | текст итога выбора и набор кнопок | снимки `streamNextChosen next`…`noChoice` (кнопки `[📋 К потоку]` в снимке); L |
| `stream-next.view.test.ts`: «выпускник с выбором…» | Б-20 | полный текст экрана | снимки `streamNext advanced`, `advancedChosen`; O21 |
| там же: `it.each` «строка выбора: Твой выбор: «%s».» (3) | Б-20, Б-6 | подпись выбора печатается как есть | снимки `advanced`, `advancedChosen`; `stream-next.scode.test.ts`: `it.each` «выбор %s — подпись выбора из таблицы текстов» |
| там же: «без подписи выбора строки «Твой выбор» нет»; «не прошёл: строки «дальше» нет…»; «ещё учится: последствий нет» | Б-15, Б-20 | отрицания | снимки `notAdvanced`, `unfinished`, `studying` |
| там же: `it.each` «строка-причина … напечатана как есть» (3); `it.each` «исход «%s»: своя подпись…» (2) | Б-20 | тексты строк-причин и исходов | снимки `studying`, `abandoned`, `notEnrolled`, `notAdvanced`, `unfinished` |
| `stream-next.scode.test.ts`: «запись в другом потоке не в счёт…» | Б-6 | `getStudentInStream` по `streamId` адреса | тот же файл: «прошёл (advanced), выбора не делал…» (вход чтения) |
| там же: «потока нет — экран закрыт отказом с кодом потока» | Б-9 | отказ `getStream`, код только возвращает `stream` | платформенный транзит, своей ветки нет |
| там же: `it.each` «исход %s, выбор %s: ссылки нет и она не читается» (4) | Б-15, Б-22 | экран не читает `getGroupInvite` | код его не читает; отрицание без требования |
| там же: «повторное нажатие того же выбора…»; «смена выбора: «повторить», затем «не решил»…» | Б-6 | проверяли `StreamsWorld`, а не код | `it.each` «`%s` — setNextPreference с потоком и литералом…» |
| там же: «исход %s: «повторить» записано, «дальше» остаётся отключённым» (2) | Б-6 | `wantsRepeat` доступно у непрошедшего | `it.each` доступности «не прошёл: «дальше» отключено…» + вход команды в `it.each` выбора |
| там же: «NEXT_NOT_ALLOWED перехвачен: исход сменился на «не пройден»…»; «NOT_COMPLETED перехвачен…» | Б-6 | тот же `caught: stay` | «NEXT_NOT_ALLOWED перехвачен…»; A |
| там же: ряды `it.each` (`unfinished` в доступности; `enrolled`, `abandoned`, `учится`, `зачислен`, `ушёл` в «действия скрыты») | Б-6 | код различает только флаги `canChooseNext`/`canChooseRepeat` | оставлены `not_advanced`, `записи нет`, `active`, `abandoned` в данных (там класс «причина» различается) |
| `stream-next-chosen.scode.test.ts`: «после последнего модуля курса…», «место модуля неизвестно…» | Б-3/Б-6 | ветки `NextChoiceReads.nextModule` | `stream-next.scode.test.ts`: «прошёл (advanced), выбора не делал» (isLast), «место модуля неизвестно (ok(undefined))…»; B, C |
| там же: ряд «записи нет» в `it.each` «только название» | Б-6 | `preference === undefined` | «выбора нет (запись идёт)…» |
| `study-outcome.ncode.test.ts`: `it.each` «исход %s из payload — в data.outcome» (3); `it.each` ссылок (3→1) | Б-6 | данные исходов и ссылка | «advanced, следующий модуль есть…» (теперь с чтением `getStream`), `it.each` «not_advanced/unfinished — место модуля не читается», одна ссылка; J |

### `decide-enrollment-request`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `enrollment-approved.view.test.ts`, `enrollment-requested.view.test.ts`, `student-enrolled.view.test.ts` (по 1–2 `it`) | Б-20 | тексты уведомлений | снимки `enrollmentApproved approved`, `enrollmentRequested request`/`noName`, `studentEnrolled enrolled`/`noName`; M, N, O14, O15 |
| `enrollment-declined.view.test.ts`: 3 `it` (текст; «куда писать… нет «контакт»»; причина с разметкой и 500 символов) | Б-20, Б-15 | текст и причина как есть | снимки `enrollmentDeclined declined`, `long`, `markdown`; M |
| `enrollment-requests.view.test.ts`: 5 `it` «заявки — текст» (заголовок, «Страница i из N», нет «Страница», «Заявок нет», «нет слов «Заявок нет»») | Б-20, Б-15 | текст экрана | снимки `enrollmentRequests page1`, `last`, `single`, `empty`; O22 |
| `enrollment-declined.ncode.test.ts`: «причина с разметкой и длинная приходят как есть» | Б-6 | `reason` без обрезки | «название потока — из getStream, причина — из payload без изменений»; P |
| `enrollment-request.scode.test.ts`: «не-ментор: отказ чтения заявок…» | Б-9, Б-1 | отказ `listEnrollmentRequests` | `backend/stream/src/student/uc/list-enrollment-requests.uc.test.ts`: «не ментор потока (пользователь без роли) — ACCESS_DENIED…» (проверка — открыт названный `it`; вызов UC в тесте `frontend` — заглушка) |
| там же: «потока нет — экран закрыт отказом…» | Б-9 | отказ `getStream` | транзит |
| там же: ««Отклонить» — форма с одним полем `reason`» | урок 7, TST-09 | подпись и подсказка из `F.meaning` домена | `Def` + снимок состояния; `backend/stream/src/student/uc/decline-enrollment-request.uc.test.ts` (вход) |
| там же: «сначала подтверждение («Студент получит сообщение»)» | урок 7, TST-09 | текст `confirm` из `Def` | объявление действия в манифесте |
| там же: «пустая причина — отказ схемы домена на поле reason» | Б-1 | валидация входа | `backend/stream/src/student/uc/decline-enrollment-request.uc.test.ts`: «без причины — отказ валидации входа» |
| там же: `it.each` перехвата approve (NOT_FOUND-ряд) и decline (NOT_FOUND-ряд); `it.each` не перехвачен approve (NO_STEPS-ряд) | Б-6 | один `caught: stay` / один не перехваченный отказ | оставлены по одному на действие; E |
| `enrollment-requests.scode.test.ts`: `it.each` «заявок %i — страниц %i» (5), «страница за концом — последняя» | Б-3 | граница страниц | `frontend/app/src/page-window.test.ts` (помощник); G |
| там же: «одно чтение getUsersByIds на страницу» | Б-6 | выбор id для чтения | «имена последней страницы — одним чтением…» (id среза `rows`) |
| там же: «отказ чтения заявок закрывает экран», «админ, не ментор…», «потока нет» | Б-9, Б-1 | транзит отказов | `list-enrollment-requests.uc.test.ts`: «не ментор потока…»; `platform/domain/src/stream/stream/stream.policy.test.ts`: `describe` `StreamPolicy.canDecideRequests` (в т. ч. админ) |

### `decide-group-join`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `group-request.view.test.ts`: «ждёт решения, имя и ник…», «профиля нет…», `it.each` «заявка %s: вместо причины…» (2), `not.toContain(REASON)` | Б-20, Б-15 | текст экрана | снимки `groupRequest pending`, `noProfile`, `approved`, `declined`; O20 |
| `group-request.scode.test.ts`: «строки итога в данных нет» | Б-15 | нет `decisionLabel` у `pending` | `toStrictEqual` в «заявка ждёт решения: имя, ник…» |
| там же: «заявки с таким адресом нет…», «отказ домена на чтении заявки…» | Б-9, Б-1 | транзит отказов | `backend/stream` `get-group-join-request` (код отказа `NOT_FOUND` — домен); транзит |
| там же: «NOT_FOUND перехвачен (участник исчез)»; «REQUEST_NOT_PENDING перехвачен (…принял раньше)» у `decline` | Б-6 | один `decide()` на оба действия | «REQUEST_NOT_PENDING перехвачен (…отклонил раньше)»; D |
| там же: «сначала подтверждение с текстами ux» | урок 7, TST-09 | текст `confirm` | `Def` + снимок состояния |
| там же: `it.each` «действий нет» (2→1); строки `toBe('✅ Принять')` у подписей; `APPROVED_LABEL`/`DECLINED_LABEL` — литералы → `GROUP_REQUEST_TEXTS` | Б-6, урок 7 | код различает `status === 'pending'` | `approved`; таблица статус → `decisionLabel` сохранена |

### `enroll-in-stream`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `stream-enroll.view.test.ts`: 21 `it` (запрос слова и предел; остаток 2 и 1; срок блокировки и без запроса; «уже записан»; без слова/закрыт; идущий поток ×4; заявка подана; отклонена и 500 символов; `abandoned`/`completed`; blockReason ×3 + нет ×3; строка ментора с ником; нет ментора; 4 строки «строка есть») | Б-20, Б-15 | все тексты состояний | снимки `streamEnroll openKey`, `openJoin`, `wrongOnce`, `wrongTwice`, `exhausted`, `withMentor`, `withMentorNoNick`, `runningKey`, `runningJoin`, `requested`, `declined`, `declinedLong`, `declinedMarkdown`, `left`, `finished`, `closed`, `enrolledHere`; O18 |
| `stream-enrolled.view.test.ts`: 11 `it` | Б-20, Б-15, TST-09 | текст «Вы записаны», «Войти в группу», состояния; `StreamEnrolledScreenDef.label` toBe | снимки `streamEnrolled withGroup`, `withoutGroup`, `accepted`, `requested`, `notEnrolled`; O16 |
| `stream-enroll.scode.test.ts`: «потока нет…» | Б-9 | транзит | — |
| там же: «выбыл из этого потока при живой записи в другом» | Б-6 | другие записи экран не читает | «живая запись в другом потоке не мешает…» |
| там же: `mentor в данных есть: %s` (2) | Б-6 | `mentor` не зависит от статуса | «профиль ментора с ником…» |
| там же: ««Записаться» без слова: исход requested…», «верное слово: исход requested…» | Б-6 | `done` ведёт на `streamEnrolled` для любого исхода кроме `wrong_key` | ««Записаться» — enrollStudent без слова…», «верное слово — enrollStudent с этим словом…» |
| там же: «данные открытого экрана слова не содержат» | Б-6 | слово не в данных | `toStrictEqual` без `enrollmentKey` в «поток со словом, в серии…» |
| там же: «ментор открывает экран записи своего потока…»; 3 из 4 рядов `refusals` | Б-6 | `caught` не задан | оставлен `STUDENT_ENROLLMENT_CLOSED` на `join` и «те же отказы на слове» |
| там же: сокращены ряды `it.each` (`archived`; `not_advanced`/`unfinished`; `enrolled`; 4 из 5 рядов категории) | Б-6 | код видит `acceptsEntry`, `ownCategory`, `inProgress` | оставлены по одному ряду класса; H, I |
| `stream-enrolled.scode.test.ts`: «отклонённая заявка — данных нет», «запись в другом потоке…», «чужая запись…», `it.each` статусов (4→1) | Б-6 | ветка `status not in (enrolled, active, requested)` | «запись abandoned (ушёл) — данных нет», «записи нет…» |
| там же: «записался в наборе… создана запись», «подал заявку в идущий поток…» | Б-6 (тест `EnrollWorld`, не кода) | цепочка экран → экран на фейке | данные — «запись enrolled…», «заявка requested…»; переход — `stream-enroll.scode.test.ts` ««Записаться» без слова…» |

### `manage-stream`, `reinstate-student`, `student-group`, `review-alumni`, `review-outsiders`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `manage-stream/*.view.test.ts` — файлы целиком: `topic-removal-soon` (`it.each` ×3), `student-removed` (2), `program-finished` (2), `stream-topic-finished` (1), `stream-topic-welcome` (2), `study-stalled` (1), `stream-completed` (3) | Б-20, Б-15, Б-3 | тексты уведомлений; `WITH_TOPIC`/`NO_TOPIC` = снимки `streamCompleted withTopic`/`noTopic`; «выбора и приглашения нет» — отрицание; склонение дней — помощник | снимки `topicRemovalSoon advanced`/`notAdvanced`/`noDay`, `studentRemoved removed`/`otherStream`/`byMentor`, `programFinished finished`/`noName`, `streamTopicFinished finished`, `streamTopicWelcome welcome`/`noVenue`, `studyStalled first`/`repeat`, `streamCompleted withTopic`/`noTopic`; помощник — `manage-stream/inactivity-texts.test.ts` (оставлен); K, O3–O8 |
| `reinstate-student/student-reinstated.view.test.ts` (2) | Б-20, Б-15 | прогресс «0 из 12», «нет фразы» | снимки `studentReinstated reinstated`, `noProgress`; O9 |
| `student-group/student-group-outsider.view.test.ts` (4), `student-group-setup.view.test.ts` (2), `group-join-request.view.test.ts` (3) | Б-20, Б-15 | тексты | снимки `studentGroupOutsider outsider`/`noNick`/`noProfile`, `studentGroupSetup history`/`both`, `groupJoinRequest request`/`noNick`/`noProfile`; O10–O12 |
| `review-alumni/alumni-review-due.view.test.ts` (1) | Б-20 | текст | снимки `alumniReviewDue review`/`one`/`many`; O13 |
| `review-alumni/alumni-review.view.test.ts`: «две строки…», «выбор «пока не решил»», «отмеченные … «✅ »», «список пуст…» | Б-20 | текст списка | снимки `alumniReview list`, `selected`, `empty`; O19 |
| `review-outsiders/group-outsiders.view.test.ts`: «две строки…», «список пуст…» | Б-20 | текст списка | снимки `groupOutsiders list`, `empty`; O17 |
| `manage-stream/topic-removal-soon.ncode.test.ts`: `it.each` «отказ %s — отказ загрузки» (2) | Б-9 | транзит `GraduateChoice.load` | транзит, ветки нет |
| `manage-stream/program-finished.ncode.test.ts`, `candidate-notice.ncode.test.ts`: «вызовы — ровно getStream и getUsersByIds» | слияние | входы чтений | слит в первый `it` файла («имя … из чтений; вызовы — …»); S |
| `reinstate-student/student-reinstated.ncode.test.ts`: `it.each` «число — как отдал домен…» (0 из 12, 12 из 12) | Б-6 | `percent` не в данных | «название потока и прогресс «пройдено из»…» (`toStrictEqual`); Q |
| `review-alumni/alumni-review-due.ncode.test.ts` (2 `it`, файл целиком), `student-group/student-group-setup.ncode.test.ts` (1, файл целиком) | Б-9 | проводка `count` / `problems` из payload без ветвления, ссылка `at({})` без параметров | типы данных; **ничего не ловит** (см. «Сомнения») |
| `student-group/student-group-outsider.ncode.test.ts`: «одна ссылка — экран «Участники без основания» без параметров» | Б-22 | дверь без параметров | — |
| `manage-stream/remove-candidate.scode.test.ts`: «записи студента нет в потоке (NOT_FOUND)…», «сначала подтверждение с текстами старого экрана»; `callsOf(markAbandoned) == []` в «К потоку» | Б-9, урок 7, Б-15 | транзит; текст `confirm` | транзит; `Def` |
| `review-alumni/alumni-review.scode.test.ts`: «отказ домена на чтении списка…» | Б-9, Б-1 | транзит | `backend/stream/src/student/uc/list-alumni-review.uc.test.ts`: «ментор вне организаторов — ACCESS_DENIED…» |
| там же: «полная пачка: selectAll отмечает все ALUMNI_REVIEW_BATCH…» | Б-6 | `selectAll`, `dismiss` без предела | `selectAll`-тест и «с подтверждением: dismissAlumni…» (код не знает про пачку) |
| там же: «сначала подтверждение с текстами ux» | урок 7 | `confirm` | `Def` |
| там же: «отмеченный уже решён другим организатором…» | Б-1 | идемпотентность `keepAlumni` — свойство UC | `backend/stream/src/student/uc/keep-alumni.uc.test.ts`: «повтор нажатия — не ошибка…», «у человека нет записей-выпускников (записей нет вовсе или он учится) — тишина, не ошибка» |
| там же: `expect(kit.ucs.names()).toEqual(before)` в `toggle` | Б-22 | «сервер не зовётся» у локального действия | свойство рантайма локальных действий |
| `review-outsiders/group-outsiders.scode.test.ts`: «описание действия (UI-38)»; «сначала подтверждение»; «отказ домена на чтении списка»; «исключили последнего»; ряды `HAS_BASIS`, `NOT_FOUND`; `rows` из «действие одно, доступно» | TST-09, урок 7, Б-9, Б-6 | объявление, `confirm`, транзит, `caught` | `Def`; `list-group-outsiders` UC; «NOT_OUTSIDER перехвачен…»; «список пуст…»; F |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `stream-next.scode.test.ts`: константы подписей | литералы «Модуль пройден.», «…откроется после повторного прохождения.» и т. д. → `STREAM_NEXT_TEXTS.*`; `NEXT_DISABLED` = `StudentErrors.NEXT_NOT_ALLOWED.label`; `it.each` меток выбора → `STREAM_NEXT_TEXTS.preference[…]` | Б-20, урок 7: текст у `Def` |
| `stream-next.scode.test.ts`: `it.each` выбора | без проверки подписи после повторного открытия | подпись держит тест «выбор %s — подпись…» |
| `stream-next.view.test.ts`: «последний модуль», «следующий не прочитан», «темы нет» | `toContain(<вся строка>)` → фрагмент ветки («— курс пройден:», «набор на следующий модуль,», «в группе до пересмотра выпускников;») | Б-20: ветка без примера, текст у снимка |
| `stream-next-chosen.scode.test.ts` | убраны `withGroupInvite`, `INVITE`, `getGroupInvite == []` | Б-15 |
| `study-outcome.ncode.test.ts` | «advanced, следующий модуль есть…» + проверка `getStream` по `streamId`; ссылка — один тест | слияние, Б-6 |
| `group-request.scode.test.ts` | `APPROVED_LABEL`/`DECLINED_LABEL` из `GROUP_REQUEST_TEXTS` | урок 7 |
| `group-request.view.test.ts` | «ника нет» — `toContain('Кто: Иван Петров')`; остаются «ника нет», «граница суток», «данных нет» | Б-20; ветка без примера (`noNick` у `groupRequest` нет) |
| `stream-enroll.scode.test.ts` | `text:` блокировки → `STREAM_ENROLL_TEXTS.lockedReason`; поле `enrollmentKey` без литералов подписи и подсказки (остаются `kind`, `optional`, `secret: true`, нет `limits`/`example`); убран `primary`; убран `not.toContain(ENROLLMENT_CLOSED)`; сокращены `it.each` (см. выше); отказ — один ряд с кодом | Б-20, урок 7, Б-15; пометка `secret` сохранена (связана с якорем `review-input.scode`) |
| `stream-enroll.view.test.ts` | файл 271 → 2 `it`: ссылка на сообщество (URL в выводе) и «записан в этом потоке — строка про ментора остаётся» | ветки без примера: `communityUrl` и `mentor` при `enrolledHere` |
| `enrollment-requests.view.test.ts` | убран `describe` текста и `linesOf`; остались кнопки (ряд листания) и подпись строки (зона, усечение, граница) | Б-20; логика вида без примера |
| `enrollment-request.scode.test.ts` | `it.each` перехвата/отказа → по одному `it` на действие; код отказа — литерал `STUDENT_ENROLLMENT_CLOSED` | Б-6 |
| `alumni-review.view.test.ts` | «срок 1 мес.» → `toContain('через 1 мес.')`; «без имени» → `toStartWith('— без имени, «Основы»')`; «данных нет» → `AlumniReviewScreenDef.label` | Б-20 |
| `group-outsiders.view.test.ts` | «без имени и ника» → `toBe('— вошёл 02.12.2026, 14:35')`; «данных нет» → `GroupOutsidersScreenDef.label` | Б-20, Б-15 |
| `program-finished.ncode.test.ts`, `candidate-notice.ncode.test.ts` | два `it` → один | слияние |
| `enroll-in-stream/stream-enroll.scode.test.ts` и др.: `it.each` на один ряд | перевод в `test` | форма без изменения поведения |

## Новые якоря (тесты, названные в «где покрыто»)
| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `frontend/app/src/page-window.test.ts`: «номер за концом — последняя страница и её окно» | G (`enrollment-requests.scode`: страница за концом, границы страниц) — шаг `frontend/app` |
| `backend/stream/src/student/uc/list-enrollment-requests.uc.test.ts`: «не ментор потока (пользователь без роли) — ACCESS_DENIED…» | `enrollment-request.scode`, `enrollment-requests.scode` |
| `backend/stream/src/student/uc/decline-enrollment-request.uc.test.ts`: «без причины — отказ валидации входа» | `enrollment-request.scode`: пустая причина |
| `backend/stream/src/student/uc/list-alumni-review.uc.test.ts`: «ментор вне организаторов — ACCESS_DENIED…» | `alumni-review.scode` |
| `backend/stream/src/student/uc/keep-alumni.uc.test.ts`: «повтор нажатия — не ошибка…», «у человека нет записей-выпускников…» | `alumni-review.scode`: «отмеченный уже решён другим» |
| `platform/domain/src/stream/stream/stream.policy.test.ts`: `describe` `StreamPolicy.canDecideRequests` | `enrollment-requests.scode`: «админ, не ментор» |
| `frontend/streams/logic/src/choose-next/stream-next.scode.test.ts`: «прошёл (advanced), выбора не делал…», «место модуля неизвестно (ok(undefined))…» | `stream-next-chosen.scode` (ветки `NextChoiceReads`) |
| `frontend/streams/logic/src/decide-group-join/group-request.scode.test.ts`: «REQUEST_NOT_PENDING перехвачен (другой организатор отклонил раньше)…» | `decide()` у `decline` |
| Снимки превью (не правились): `streamNext *`, `streamNextChosen *`, `streamEnroll *`, `streamEnrolled *`, `enrollmentRequests *`, `groupRequest *`, `alumniReview *`, `groupOutsiders *`, `studyOutcome *`, `studyOutcomeChanged *`, `topicRemovalSoon *`, `streamCompleted *`, `studentRemoved *`, `programFinished *`, `streamTopicFinished *`, `streamTopicWelcome *`, `studyStalled *`, `studentReinstated *`, `studentGroupOutsider *`, `studentGroupSetup *`, `groupJoinRequest *`, `alumniReviewDue *`, `enrollmentApproved/Declined/Requested *`, `studentEnrolled *` | все удалённые `view`-тесты |

## Дыры, дубли вне границ, сомнения

**Дыры**
- `alumni-review-due.ncode`, `student-group-setup.ncode`: payload → данные (`count`, `problems`) теперь без теста; мутация `count + 1` не роняет ничего (`ncode` в превью не участвует). Риск — перепутанные поля одного типа; сейчас у этих двух кодов по одному полю.
- `NextChoiceReads` (`choose-next/next-choice-reads.ts`) и `GraduateChoice` (`manage-stream/graduate-choice.ts`) не имеют своих тестов; их ветки держат тесты экранов/ncode (мутации B, C, R). Помощник общий для двух экранов — полезен свой тест.
- Формы `enterKey`/`decline` объявляют метки и подсказки у `F.meaning`/`F.secret`; пометка `F.sensitive` у `enrollmentKey` потока не покрыта ни одним тестом (в `markup.md` § 6.3: вне frontend, `platform/ui`).

**Дубли вне границ**
- `frontend/streams/logic/src/shared/stream-student-card.test.ts` ↔ `student-left.ncode.test.ts`, `student-group-left.ncode.test.ts`, `enrollment-requested.ncode.test.ts`, `student-enrolled.ncode.test.ts`: первые — помощник, вторые — только делегирование (`StreamStudentCard.data`/`.links`); оставлены как проводка (проверяют, что передан `payload` нужного события).
- `student-group-outsider.ncode.test.ts` ↔ `group-join-request.ncode.test.ts`: один код (`find` по `uuid`, `ok({})`), тесты построчно совпадают; каждый защищает свой класс, оставлены.

**Сомнения**
- Мутации для Б-1 (удаления со ссылкой на `backend`/`domain`): тесты `frontend` кормятся заглушкой UC (`refuse(...)`), поэтому мутация реального UC их не роняет — ссылка «где покрыто» основана на открытом названном `it` у владельца (разрешено брифом, «или открытый названный `it`»), а не на падении при мутации.
- Удалены ряды `it.each` по статусам, которые код сводит к одному классу (`advanced`/`not_advanced`/`unfinished` → `completed`; `enrolled`/`active` → `inProgress`). Если домен позже начнёт различать их в `ownCategory`, тесты нужно будет вернуть — маппинг статус → категория живёт в фейке `EnrollWorld`, а не в коде экрана.
- Известный случай `stream-completed.view` (`WITH_TOPIC`/`NO_TOPIC`) удалён целиком, а не оставлен «по константам вида»: оба варианта показывают снимки `streamCompleted withTopic` и `noTopic` (мутация K); отдельной логики вид не содержит.
- `stream-next.scode.test.ts` и др.: `STREAM_NEXT_TEXTS.preference[preference]` в ожидании — тот же индекс, что у кода; подмена ключа ловится (ряды различаются), подмена самого текста — нет (её держит снимок).
- `studyOutcomeChanged` и другие `ncode` без ветвления (`enrollment-approved`, `study-stalled`, `student-removed`, `student-left`…): оставлены по одному тесту данных и ссылки, хотя ветвления нет, — защищают разные поля одного типа (`streamId`/`studentId`), без них перепутанное поле тип не заметит. Если ревью сочтёт это Б-9, удаляются без потерь для ветвлений.
