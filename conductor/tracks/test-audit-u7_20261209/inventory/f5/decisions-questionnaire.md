# Решения Ф5 · questionnaire
Тестов до → после: 95 → 68 (`CI=true bun test ./backend/questionnaire`; без Ф3-файла `infra/questionnaire.json-repo.test.ts` (26 `it`, не тронут): 69 → 42). `bun test ./backend/questionnaire ./platform/domain/src/questionnaire` — 207 pass, 0 fail. biome и `tsc -p backend/questionnaire` чисты. Прод-код и домен не менялись.

После `8ad9d92` и ревью Ф5: 68 → 70 (`decline-invite` — отказ Ar наружу; `get-respondent-view` — литералы вида вопроса в схеме выхода); из smoke убрана вторая команда `dispatch`, из трёх UC — литерал `error.kind`.

## Мутации
Домен мутирован под `flock`, прогон `./platform/domain/src/questionnaire ./backend/questionnaire`, откат копией; `git status` после — только тесты.

| Буква | Мутация (файл: что) | Падает до (удалённые `it`) | Падает после |
|---|---|---|---|
| M1 | `questionnaire.ar.ts:379` `answer`: страж `NOT_IN_PROGRESS` отключён | backend `answer`: «анкета не в работе…» | домен `questionnaire.ar.test.ts`: «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS…» |
| M2 | `questionnaire.ar.ts:382`: убрана проверка `QUESTION_NOT_CURRENT` | backend `answer`: «вопрос не текущий», «закрытый вопрос с кодом ответа текущего» | домен: «вопрос из пула, но не текущий…», «ответ на другой вопрос во время шага…»; backend: «повтор ответа после принятия…» (оставлен) |
| M3 | `questionnaire.ar.ts:392`: убран `INVALID_ANSWER` | backend `answer`: «ответ не подходит» | домен: «код не из вариантов…», «среди кодов есть неизвестный…» |
| M4 | `questionnaire.policy.ts`: `isRespondent.check = () => true` | backend ×4 UC: «чужой человек» и «администратор» | домен: `isRespondent` «другой пользователь», «admin, не респондент», `canAccess` «чужой не-админ»; backend: «администратор…» ×4, `getRespondentView` «чужой человек» |
| M5 | `isRespondent.check` пропускает админа (`isOf \|\| isAdmin()`), урок 13 | backend ×4 UC: «администратор» | домен: «admin, не респондент — denied» (строка в домене есть, не удалена) + оставленные «администратор» ×4 (последний страж проводки: `isRespondent`, а не `canAccess`) |
| M6 | `answer.uc.ts`: `if (!answered.ok) return answered;` убрано | — | backend `answer`: «повтор ответа после принятия…» |
| M7 | `question.ts:133`: убран `minLength(1)` пула | backend `start-questionnaire`: «пустой пул — INPUT_VALIDATION» | домен `question.test.ts`: «пустой список вопросов — отклоняется» |
| M8 | `questionnaire.module.ts`: `jobs: {}` | — | smoke «runJob…» |
| M9 | `questionnaire.module.ts`: `startQuestionnaire` → другой UC | — | smoke «dispatch…» |
| M10 | `sweep-abandoned-questionnaires.job.ts`: убран `needsSweep`-пропуск | цепочка 3→6→9 (не ловила) | «повторный прогон на той же ступени…» |

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, мутация) / почему не нужно |
|---|---|---|---|
| `answer.uc.test.ts`: «анкета не в работе — NOT_IN_PROGRESS» | Б-1 (дубль Ф4) | страж статуса `answer`, прохождение отказа Ar | домен `questionnaire.ar.test.ts`: «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS…» (M1); проводку «отказ Ar наружу» держит оставленный «повтор ответа…» (M6). Правило `answer` в Ar одно на метод — один отказ на UC |
| `answer.uc.test.ts`: «вопрос не текущий — QUESTION_NOT_CURRENT» | Б-1/Б-6 | то же, второй отказ того же метода | домен: «вопрос из пула, но не текущий…» (M2); в UC остался «повтор ответа после принятия…» (последовательность ok → отказ: вторая запись не пишется) |
| `answer.uc.test.ts`: «закрытый вопрос с кодом ответа текущего — QUESTION_NOT_CURRENT» | Б-6 | повтор того же отказа | то же (M2) |
| `answer.uc.test.ts`: «ответ не подходит — INVALID_ANSWER без payload» | Б-1 | отказ `buildValidationSchema` через Ar | домен: «код не из вариантов…», «среди кодов есть неизвестный…» (M3); проводка — M6 |
| `answer.uc.test.ts`: `it.each` INPUT_VALIDATION (6): пустой код вопроса, код не задан, ответ не задан, ответ — число, массив чисел, анкета — не uuid | Б-8 | разбор `v.string()`, `nonEmpty`, `union`, `F.uuid` | платформа; своей логики нет (`nonEmpty` кода вопроса — без смысла: пустой код всё равно отдал бы QUESTION_NOT_CURRENT); значения — снимок `docs/state`; форма ответа проверяется движком — `questionnaire-engine.test.ts` (Ф4) |
| `answer.uc.test.ts`: `it.each` «чужой человек» | Б-1 | `isRespondent` не пускает чужого | домен `questionnaire.policy.test.ts`: «другой пользователь — denied» (M4) |
| `go-back`, `keep-answer`, `skip-clarification`: `it.each` INPUT_VALIDATION (3×3): пустой код вопроса, код не задан, анкета — не uuid | Б-8 | как выше | как выше |
| `go-back`, `keep-answer`, `skip-clarification`: `it.each` «чужой человек» (×3) | Б-1 | как выше | домен: «другой пользователь — denied» (M4) |
| `start-questionnaire.uc.test.ts`: «пустой пул — INPUT_VALIDATION» | Б-18 | порог `minLength(1)` пула | домен `question.test.ts`: «QuestionnairePoolSchema — пороги длины > пустой список вопросов» (M7) |
| `start-questionnaire.uc.test.ts`: «выход — questionnaireId: uuid записанной анкеты» | Б-6 | выход = uuid записи | слит в первый тест (там же запись и событие); regex `^[0-9a-f-]{36}$` — `F.uuid`, Б-8 |
| `start-by-invite.uc.test.ts`: «не публикует started (Т5)» | Б-9 («событий нет» отдельным `it`) | отсутствие события | слит в первый тест (`published` пуст после перехода) |
| `get-respondent-view.uc.test.ts`: «чтение ничего не пишет и не публикует» | Б-9 | query не пишет | вид `query` в Def (снимок); UC не регистрирует агрегат в UoW — в коде `getRespondentView` записи нет |
| `sweep-abandoned….job.test.ts`: «цепочка 3 → 6 → 9 ч» | Б-1 | ступени `sweepIdle` | домен `questionnaire.ar.test.ts`: `describe sweepIdle` (3 ч, 6 ч, 9 ч), `needsSweep`; пропуск Job — новый «повторный прогон…» (M10) |
| `questionnaire.module.test.ts`: «запуск → два ответа → завершение → список; likert → отказ; abandon; get*» | Б-5 | сценарии UC в тесте модуля | `answer`, `start-questionnaire`, `send-likert-invite`, `start-by-invite`, `abandon`, `decline-invite`, `get-*.uc.test.ts`; состав команд — Б-7 (снимок/`arch:check`) |
| `questionnaire.module.test.ts`: «Другое → пропуск → назад → оставить: каждый новый UC по разу» | Б-5 | сценарии `skip/goBack/keepAnswer` | `skip-clarification`, `go-back`, `keep-answer.uc.test.ts`; правила — `questionnaire.ar.test.ts` |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `answer`, `go-back`, `keep-answer`, `skip-clarification`: доступ | `it.each` чужой/админ → один «администратор — ACCESS_DENIED…» | Б-1 + урок 13: админ отличает проводку `isRespondent` от `canAccess` (M5) — последний страж; «чужой» держит домен (M4) |
| `answer`: «повтор ответа после принятия…» | имя уточнено: «…отказ Ar QUESTION_NOT_CURRENT проходит наружу…» | остался единственным отказом Ar в UC; убраны `error.kind` (урок 7) |
| `sweep-abandoned….job.test.ts` | «цепочка 3→6→9» → «повторный прогон на той же ступени — события нет, запись не пишется» | цепочка дублировала `sweepIdle`; пропуск `needsSweep` — единственное, что Job решает сам (M10) |
| `start-questionnaire.uc.test.ts`: первый тест | + проверка выхода `{questionnaireId: saved.uuid}` | слияние |
| `start-by-invite.uc.test.ts`: первый тест | + `published == []` | слияние |
| шапки «Перенос `api/…`» (job, start-*) | убраны | следы переезда |
| `questionnaire.module.test.ts` | 2 сценарных теста → 2 smoke: `dispatch` (startQuestionnaire + getQuestionnairesByUser, запись проверена новым `QuestionnaireJsonRepo`) и `runJob` (простой 9 ч → abandoned на диске) | строка «Модуль»; `subscribe` нет — у модуля нет ER (`reactions: {}`) |

## Новые
| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `questionnaire.module.test.ts`: «dispatch: startQuestionnaire пишет анкету на диск…» | Модуль | M9 (регистрация UC), сборка `QuestionnaireJsonRepo` |
| `questionnaire.module.test.ts`: «runJob: анкета, простаивающая 9 ч, закрыта…» | Модуль | M8 (регистрация Job) |
| `sweep-abandoned….job.test.ts`: «повторный прогон на той же ступени…» | Job | M10 |

## Новые якоря
| Тест | На кого ссылается |
|---|---|
| нет | `backend/questionnaire` в «Якорях» не упомянут; ссылки ведут в домен (`questionnaire.ar.test.ts`, `questionnaire.policy.test.ts`, `question.test.ts`), чужие шаги его не удаляют |

## Оставлено с обоснованием
- Строка «администратор» (×4 UC) — не удалена, хотя `admin` есть в домене: она ловит замену `isRespondent` на `canAccess` в `policy` Def UC; домен проводку не видит. Дыры домена нет: M5 роняет «admin, не респондент» в `questionnaire.policy.test.ts`.
- `get-questionnaires-by-user`: «чужой человек — ACCESS_DENIED» (`canListFor`) и `get-respondent-view`: «чужой — ACCESS_DENIED», «админ читает чужую» — единственный denied и allowed-ветка проводки `canAccess`.
- `start-questionnaire`: «системный вызов без человека — ACCESS_DENIED» — проводка `hasRespondent` (в домене проверено на правиле, не на UC).
- `abandon`: «повтор на abandoned — без записи» — своё условие UC (`version !== storedVersion`), не Ar.

## Дыры, дубли вне границ, сомнения
- **Дыра (Job):** у `sweep-abandoned-questionnaires` нет теста «сбой одной записи» (`failed: 1`, остальные обработаны) — брифом требуется для Job; новым тестом не закрывал.
- **Дыра (UC):** у `send-likert-invite` и `decline-invite` нет тестов отказа (`ACCESS_DENIED` без человека для `send-likert-invite` — Policy `hasRespondent` как у `start-questionnaire`); проводка `hasRespondent` проверена одним UC.
- Дубль вне границ: `questionnaire.json-repo.test.ts` (Ф3) — не пересматривался.
- Сомнение: сценарий «разбор `answer` как `union([string, array])`» целиком в Б-8; если `questionCode: nonEmpty` когда-нибудь получит смысл (напр. формат кода), нужен тест в схеме домена.
- Чужие изменения в рабочем дереве (`wish`, `platform/domain/src/wish`) — не мои.
