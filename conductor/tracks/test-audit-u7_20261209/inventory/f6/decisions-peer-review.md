# Решения Ф6 · peer-review
Тестов до → после: 110 → 88 (`CI=true bun test ./frontend/peer-review`; прогонов, `it.each` считан по строкам)

Проверки: `biome check` — чисто; `tsc --noEmit -p frontend/peer-review/{logic,chat}` — чисто; превью — 444 pass, 0 fail. Тестов в `frontend/peer-review/chat` нет — `review-texts.ts` (ФР-2) не держит ни один тест шага, нечего размечать.

## Мутации
«До» — тесты из `HEAD`; «после» — текущие.

| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| H | `review-campaign.scode.ts`: `if (userIds.length > 0)` → `> 1` | «автор — ментор …» (+ «один адресат» не падает) | «автор — ментор: адресат — студент, имя субъекта окна из getUsersByIds» |
| I | `review-hub.scode.ts`: цикл по `listed.value.entries()` вместо `shown.entries()` | «страница 0 …», «страница 1 …», «getStream — по одному разу …», «карточка с total === 1 на другой странице …» | первые три |
| J1 | `platform/domain/.../review.state.ts`: `v.maxLength(1 + MAX)` | review-input: «текст из 3501 знаков — rejected …», якорь «действие write: поле «Отзыв» …» | якорь «действие write: поле «Отзыв» …»; backend `create-review.uc.test.ts`: «длина MAX + 1 (3501) — INPUT_VALIDATION …» |
| J2 | там же: `v.minLength(1 + MIN)` | review-input: «текст из 10 знаков — принят …», якорь | якорь; backend: «длина MIN (10) — запись и событие» |
| K | `review-input.scode.ts`: `write` — `disabled` вместо `hidden` при прочих статусах | четыре «состояния …» + строки `missing`, `noRecipient` таблицы доступности | те же четыре «состояния …» (строки `missing`/`noRecipient` — дубль) |
| L1 | `mentor-invited.ncode.ts`: `outcome` зашит `'completed_passed'` | три строки `it.each` исходов | «контекст и исход — из payload, название и имя — из чтений» (исход `dropped`) |
| L2 | `subject-invited.ncode.ts`: то же | три строки | «контекст и исход — из payload, название потока — из getStream» |
| N | `review-cards.ts`: `MEMBER_STATUSES.enrolled` → `'studying'` | не падает (строка `enrolled` была с `neverStarted: true`) | «одногруппник в статусе enrolled …» (строка переписана) |
| N2 | там же: `neverStarted` игнорируется | строки `abandoned, true` | строка `abandoned, true` |
| T | убрать `if (!x.ok) return x;` в `scope-reviews.scode.ts` / `review-hub.scode.ts` | отказ-тесты | `tsc` TS2339 (`value` у `Err`; проверено на `frontend/courses/logic/src/browse-courses/module-card.scode.ts` — тот же шаблон) |
| U | `platform/ui/.../review-input.screen.ts`: убрать `ReviewCampaignErrors.NOT_FOUND` из `catches` | «перехваченный отказ REVIEW_CAMPAIGN_NOT_FOUND …» | не падает — см. «Сомнение 1» |

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `frontend/peer-review/logic/src/read-scope-reviews/scope-reviews.scode.test.ts`: «потока нет — экран refused с кодом NOT_FOUND потока, отзывы не читаются» | Б-9 | проброс отказа `getStream` | проброс (`return stream`); без него `tsc` (T) |
| там же: «отказ listScopeReviews — экран refused» | Б-9 | проброс | T |
| там же: `it.each` «отказ %s — экран refused» (`getReviewOccasions`, `getStreamMembers`, `getUsersByIds`) | Б-9 | проброс трёх чтений | T |
| `frontend/peer-review/logic/src/write-reviews/review-campaign.scode.test.ts`: «один адресат — одна строка, без автоперехода» | Б-6 | «автоперехода» в коде нет, строки `open` = адресаты окна | «автор — ментор: адресат — студент …» (один адресат, роль ментор), «строки open — адресаты окна, ключ — userId»; буква H |
| `frontend/peer-review/logic/src/write-reviews/review-hub.scode.test.ts`: «карточка с total === 1 на другой странице — её адресаты не читаются» | Б-6 | чтения только по `shown` | «getStream — по одному разу на различный scopeId показанной страницы» (тот же цикл по `shown`), буква I |
| там же: «отказ getMyCampaigns — экран refused с кодом отказа» | Б-9 | проброс | T |
| `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts`: `it.each` «доступность write при %s» — строки `missing`, `noRecipient` | Б-6 | `write` скрыт при не-`open`/не-`closed` | «адресата нет в списке окна — noRecipient …» и «кампании нет (NOT_FOUND) — missing …» (`actionNames` без `write`), буква K |
| там же: `it.each` «текст из %d знаков — rejected …» — строка MAX + 1 | Б-6 / Б-3 | схема поля | строка MIN − 1 остаётся (проводка `rejected`); границы — домен/backend: `create-review.uc.test.ts` «длина MAX + 1 (3501) — INPUT_VALIDATION …», буква J1 |
| там же: `it.each` «текст из %d знаков — принят, createReview вызван» (MIN, MAX) | Б-3 | границы принятия | backend `create-review.uc.test.ts`: «длина MIN (10) / MAX (3500) — запись и событие»; пределы поля — якорь «действие write: поле «Отзыв» …»; буквы J1, J2 |
| там же: `it.each` «перехваченный отказ %s …» — строки `REVIEW_RECIPIENT_NOT_ALLOWED`, `REVIEW_CAMPAIGN_NOT_FOUND` | Б-6 | `caught` одного кода, три состояния после перечитывания | остаётся строка `REVIEW_WINDOW_CLOSED`; состояния `noRecipient`/`missing` — «адресата нет в списке окна …», «кампании нет (NOT_FOUND) …»; **но** перечень `catches` — только Def (буква U, сомнение 1) |
| там же: «guide — справка» | Б-22 | дверь без параметров (`params: {}`) | адрес держит тип `ReviewGuideScreenDef.at({})`; экран справки — `review-guide.scode.test.ts` |
| `mentor-invited.ncode.test.ts`: `it.each` исходов (3 из 4 строк) | Б-6 | перенос `subjectOutcome` в `outcome` | остаётся один `it` с исходом `dropped` (не умолчание фикстуры, урок 4), буква L1 |
| `subject-invited.ncode.test.ts`: `it.each` исходов (3 из 4 строк) | Б-6 | то же | то же, буква L2 |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| review-input.scode.test.ts: «текст из %d знаков — rejected с заметкой схемы поля, UC не вызван» (2 строки с литералами схемы) | → один `it` «текст короче предела — rejected по полю text, UC не вызван», текст заметки `expect.any(String)` | литерал заметки — Def (домен `ReviewTextSchema`), урок 7 |
| review-input.scode.test.ts: `it.each` «доступность write» | убраны строки `missing`/`noRecipient`, параметр `setup` — без строк-меток `'deny'`/`'stranger'` | Б-6 (см. выше) |
| review-input.scode.test.ts: `it.each` «перехваченный отказ %s …» | → один `it` «перехваченный отказ REVIEW_WINDOW_CLOSED — stayed …» | Б-6 |
| scope-reviews.scode.test.ts: `it.each` статусов одногруппника, строка `['enrolled', true, 'never_started']` | → `['enrolled', false, 'never_started']` | строка с `neverStarted: true` не различала словарь `enrolled → never_started` и перекрытие `neverStarted` (мутация N не падала); перекрытие остаётся строкой `abandoned, true` (N2) |
| mentor-invited / subject-invited: `it.each` исходов | → один `it` по `dropped` | см. выше |
| scope-reviews.scode.test.ts: `describe` «чтения и отказы» | → «чтения» | отказов в блоке не осталось |

## Новые якоря (тесты, названные в «где покрыто»)
| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `backend/peer-review/src/review/uc/create-review.uc.test.ts`: «длина MIN − 1 / MAX + 1 — INPUT_VALIDATION …» (`it.each`), «длина MIN / MAX — запись и событие» | review-input: границы принятия и MAX + 1 |
| `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts`: «действие write: поле «Отзыв» …» (якорь, не менялся) | пределы длины в поле — падает от мутации J1/J2 |
| `frontend/peer-review/logic/src/write-reviews/review-hub.scode.test.ts`: «getStream — по одному разу на различный scopeId показанной страницы» | review-hub «на другой странице» |
| `frontend/peer-review/logic/src/write-reviews/review-campaign.scode.test.ts`: «автор — ментор: адресат — студент …» | review-campaign «один адресат» |

## Дыры, дубли вне границ, сомнения
- Оставлено: `review-guide.scode.test.ts` (открытие экрана справки, `hub` с `page: 0`), `review-received.ncode`, `mentor-invited.ncode`, `subject-invited.ncode` (данные, вычисленные входы чтений, ссылки), `scope-reviews.scode` (чтения, карточка, порядок, листание — всё собственные вычисления экрана), `review-hub.scode`, `review-campaign.scode`, `review-input.scode` (кроме перечисленного выше). Якорь «действие write: поле «Отзыв» …» не менялся.
- Сомнение 1: в `review-input.screen.ts` `catches` перечисляет три отказа (`WINDOW_CLOSED`, `RECIPIENT_NOT_ALLOWED`, `NOT_FOUND`); после правил Б-6 («одна проводка на действие») тест оставлен только на `WINDOW_CLOSED` — убрать два других кода из `catches` не упадёт ни один тест (мутация U). Альтернатива: вернуть строки `it.each` — три строки за ценой дубля кода `caught`. Решение за оркестратором.
- Сомнение 2: в именах прогонов `it.each` статусов одногруппника («… (не начинал: %s) …») булево значение не подставляется — в отчёте bun виден литерал `%s`. Тест не ложный, имя неточное; правка имени вне ТЗ шага.
- Дыра: `mainMenu` у хаба отзывов не проверяется ни одним тестом (проводка удалена массовым проходом, в `peer-review` на «одну проводку на модуль» не осталось). Ошибочный выход даёт ошибку типа (`exits.mainMenu.with()`), риск мал — но разметка требовала оставить по одной на модуль.
- Дубли вне границ: нет.
