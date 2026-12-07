# Бриф Ф3: экран «Анкета» и представление в беседе

Трек [`questionnaire-choice`](../spec.md), Ф3, режим «Стандарт». Входы: Р-1…Р-8, ФТ 5–6, [f2-domain.md](./f2-domain.md) (раздел «Внешние зависимости и вход Ф3»), [f1-row-lines.md](./f1-row-lines.md). Черновик — `dmg-tech-lead` (Sonnet, 2026-12-08); открытые вопросы решены оркестратором (раздел «Решения оркестратора»). В [ux.md](../ux.md) §§ 0, 5, 6, 7 читать с поправкой Р-3: нет ни следа, ни «Назад» новым сообщением, ни «Далее».

**Источник пакетов:** `dmg-ui` и `dmg-core` — только `node_modules` рабочей копии (`dmg-ui` 0.21.1, `dmg-core` 0.14.0); `~/dev/tools/dmg/*` не читать — там работает параллельное окно.

## Расхождения plan/spec/ux с кодом

1. **Тесты уровня бота в плане Ф3 не названы.** Они нажимают кнопки по подписям вариантов и по автокнопке «Назад», поэтому станут красными уже в Ф3. Нужно адаптировать в Ф3: `runners/u7-bot/src/ui/open-school-bot-questionnaire.test.ts` и `runners/u7-bot/tests/e2e/wish-questionnaire.e2e.test.ts` (`answerAll`, строки 289–296, 326–330). Новые e2e-сценарии — Ф4.
2. **Критерий плана «`next` … у вопроса с прежним ответом».** Действий два: `next` → `answer` и `keep` → `keepAnswer` (решение 2 оркестратора Ф2). Критерий читать как «`next` / `keep`».
3. **Текст «Этот вопрос уже не активен…» (ux § 7) не нужен.** Отказы кода экрана перехватываются перечитыванием, человек отказа не видит (`questionnaire.scode.ts:44-91`). Старую кнопку отсекает беседа («кнопка устарела»). Три новые ошибки — только в `catches`, тихое перечитывание.
4. **Р-3 по нажатиям уже выполнено.** В `questionnaire.view.ts:11-22` нет `history`, правка на месте идёт по D-UI-51.
5. **Текстовый ввод даёт новое сообщение.** По D-UI-51 сообщение человека сбивает положение места, поэтому следующий вопрос после текстового ответа или уточнения приходит новым сообщением, а прежнее теряет кнопки. Для нажатий правка на месте работает. Решение — п. 1 «Решений оркестратора».
6. **UI-38.** На одном списке данных допустимо одно действие строки: `pick` занимает `question.options`, поэтому для `mark` остаётся отдельный список `marks` (решение 4).
7. **Команда `/back`** — зарезервированный сигнал беседы (`RESERVED_COMMANDS` в `tg-bot`), уводит с экрана без прерывания анкеты. Решение — п. 2 «Решений оркестратора».

## Границы

- **Описание** `platform/ui/src/questionnaire/`: `fill-questionnaire/questionnaire.screen.ts` (манифест, примеры), `shared/questionnaire-data.ts`, `shared/questionnaire-examples.ts`. Story и UI-модуль не меняются.
- **Код** `frontend/questionnaire/logic/src/`: `fill-questionnaire/questionnaire.scode.ts`, `shared/picked-marks.ts` (и `.types.ts`), test-kit `questionnaire-world.test-kit.ts`.
- **Канал** `frontend/questionnaire/chat/src/`: `fill-questionnaire/questionnaire.view.ts`, `shared/questionnaire-text.ts`, новый класс `shared/questionnaire-buttons.ts`.
- **Домен, только флаг:** `platform/domain/src/questionnaire/questionnaire/uc/{go-back,skip-clarification,keep-answer}.uc.ts` — `visible: true` (UI-11/UI-12); `platform/domain/src/questionnaire/questionnaire.module.test.ts` — перенос из `hidden` в `visible`.
- **Оболочка и тесты:** `runners/u7-bot/src/ui/open-school-bot-questionnaire.test.ts`, `open-school-bot.preview.test.ts` и его `__snapshots__/…snap`, `open-school-bot-views.test.ts` (CH-01, код не меняется), `runners/u7-bot/tests/e2e/wish-questionnaire.e2e.test.ts` (только адаптация).
- **Не трогать:** `backend/**`, `data/`, домен кроме строк выше, `frontend/courses`, `runners/assembly`, уведомления анкеты, `dmg-ui` (правок пакета нет).

## Решения брифа

1. **Два действия «След. ▶️» и «не правили» / `[]`.**
   - Манифест: `next` (`uc: AnswerUcDef`, `answer = params.picked`) и `keep` (`uc: KeepAnswerUcDef`, вход `{ questionnaireId, questionCode }`); подпись у обоих «След. ▶️», `hint` разные.
   - Сигнал — параметр `picked`: `undefined` — «не правили», массив (и `[]`) — «правили».
   - `mark` перестаёт выбрасывать пустой массив (`scode.ts:69`): сняты все отметки — `picked: []`.
   - База переключения: `params.picked ?? question.answer?.codes ?? []`. Описание поля `picked` в `params` обновить.
   - Red-тест: адрес с `picked: []` сохраняется при перечитывании (`chosen: []`, а не прежний ответ).
2. **Доступность — в коде экрана.** Скрытие — `Availability.hidden()`; `Availability.when(…, note)` и `NOTHING_MARKED` уходят. «На шаге» = `question.clarifying`.
   - `prev`: вопрос в работе, не `intro`, `question.hasPrevious === true`; доступен и на шаге уточнения.
   - `pick`: одиночный (и Лайкерт), не на шаге. `mark`: множественный, не на шаге.
   - `write`: текстовый, не на шаге, **или** шаг уточнения любого вида.
   - `next`: множественный, не на шаге, `picked` задан и непуст, набор не равен прежнему ответу.
   - `keep`: любой вид, не на шаге, есть `question.answer`, и `picked === undefined` или набор `picked` равен `answer.codes`.
   - `skip`: шаг уточнения.
   - `next` и `keep` взаимоисключающие: набор, равный прежнему, — `keep` (иначе «снял и вернул» сделает переответ и потеряет уточнение «Другое»).
3. **Автокнопка «Назад»** гасится представлением: фильтр `kind !== 'back'` в самом начале `render`, до разбора состояний (приглашение, вопрос, итог, закрытая анкета). Фильтр `write` остаётся.
4. **Данные экрана** (`QuestionnaireData`).
   - Новое `chosen`: `v.optional(F.sensitive(v.array(v.string())))` с `description` (UI-14) — набор отмеченных: у одиночного `answer.codes`, у множественного `picked ?? answer.codes`, у текстового ключа нет.
   - `marks` — только список строк для `mark` (UI-38): `{ code, label }` без «✅ ». Для `pick` — `question.options`.
   - Метка «✅ » уходит полностью, `PickedMarks.rows` удаляется; в `PickedMarks` — `toggle` и сравнение наборов (`same`).
   - `question` — из `RespondentViewSchema` целиком (`answer`, `withText`, `clarifying`, `hasPrevious`).
5. **Правка на месте.** `history` не ставить. Исходы `pick`/`write` — `at(params)` (перечитывание). Исходы `prev`/`next`/`keep`/`skip` — `opened(params)`: адрес без `intro` и `picked`, тот же экран, путь не растёт. Совпавший адрес даёт `stayed`, а не `moved` — тест проверяет адрес, а не вид исхода.
6. **Шаг уточнения.**
   - `write` на шаге — `answer: input.text` (бриф Ф2 п. 4); `INVALID_ANSWER` у поля `text` остаётся.
   - `skip` → `SkipClarificationUcDef` (`{ questionnaireId, questionCode }`), подпись «⏭️ Пропустить», без `confirm`.
   - На шаге скрыты `pick`, `mark`, `next`, `keep`.
   - Приписка шага: «Ты выбрал «<подпись варианта с withText>». Уточни, что именно, — напиши сообщением.» Подпись — первый вариант с `withText` среди `answer.codes`. Список с отметками на шаге остаётся.
7. **Раскладка кнопок.**
   - Порядок в `actions`: … `pick`, `mark`, `write`, `prev`, `next`, `keep`, `skip`, `abandon`, `finish`, `leave` (сейчас `abandon` до `next`, а `ViewRows.join` ставит ряд на место первого названного).
   - Представление: `ViewRows.of(opts).join('digits', ['pick','mark']).join('nav', ['prev','next','keep','skip'])`; `abandon` без ключа — отдельный ряд. Ряд цифр режет мессенджер (≤ 8, при 10 — 8 + 2).
   - Подпись цифры — номер варианта по `question.options` плюс метка выбранного из `chosen`: «•» у одиночного, «✓» у множественного.
8. **Текст** (класс `QuestionnaireText`; кнопки — класс `QuestionnaireButtons`).
   - Одиночный и Лайкерт: `N. ( ) подпись` / `N. (•) подпись`; множественный: `N. [ ] подпись` / `N. [x] подпись`.
   - Выбранный вариант с `withText` и уточнением: `подпись: «текст»`; уточнение режется при показе константой класса (~80 знаков и «…»).
   - Приписки курсивом: одиночный/Лайкерт — «Одиночный выбор — нажми номер.»; множественный — «Можно несколько — отметь номера и нажми «След.».» (заменяет `MULTIPLE_HINT`); текстовый — прежний `TEXT_HINT`; шаг — п. 6.
   - Текстовый вопрос с прежним ответом: «Твой прежний ответ: «…»» (обрезка ~200 знаков).
   - Заголовок «Вопрос N из M», приглашение и запасные фразы не меняются.
9. **`F.sensitive` и снимок беседы (UI-26).** `question.answer` и `chosen` — в `data`; `data` в снимок не пишется (D-UI-53). Последнее сообщение места в снимке теперь может содержать уточнение и прежний текстовый ответ — принято (п. 3 «Решений оркестратора»). `bun run arch:check` — в начале green.
10. **Новые ошибки в `catches`:** `NO_PREVIOUS_QUESTION`, `CLARIFICATION_NOT_PENDING`, `NO_ANSWER_TO_KEEP`; `caught` у `prev`/`keep`/`skip` — `opened(params)` (тихое перечитывание, как у `next`). Текст отказа не нужен.
11. **Примеры манифеста.**
    - Новые: `other` (одиночный с «Другое», без ответа); `otherMultiple` (множественный с «Другое», отмечено — `picked`, `chosen`); `clarify` (шаг уточнения, `answer.codes: ['other']`, `hasPrevious: true`); `returned` (возврат одиночного: `answer` с `Другое: «Rust»`, `hasPrevious`, виден `keep`); `returnedMultiple` (возврат множественного: `chosen` из прежнего ответа, `[x]`, «След.»).
    - Правятся: `multiple`, `multipleMarked`, `text` — `hasPrevious: true`, `marks`/`chosen` по п. 4. `scale` и `longQuestion` текстом не меняются, кнопки — цифры.
    - Сборщики `QuestionnaireExamples` расширить (вариант с `withText`, ответ, `chosen`); `QuestionnaireExamples.marks` — без «✅ ». `params`/`data` согласованы (UI-20).
12. **Домен — только флаг:** в трёх Def `visible: true` (после `callers`, как в `answer.uc.ts`).
13. **Бот-тесты — минимум:** нажатия по подписям вариантов → цифры (`'1'`, `'2'`…); «Назад» в e2e «продолжение» → команда `/back`; новые сценарии e2e — Ф4.

## Def и реализации

| Артефакт | Файл | Что |
|---|---|---|
| Манифест | `questionnaire.screen.ts` | действия `prev` (`GoBackUcDef`), `keep` (`KeepAnswerUcDef`), `skip` (`SkipClarificationUcDef`); порядок по п. 7; 3 ошибки в `catches`; описание `params.picked`; примеры по п. 11 |
| Данные | `questionnaire-data.ts` | `chosen` (sensitive); `marks` без метки; `MarkRow` — подпись без «✅» |
| Код экрана | `questionnaire.scode.ts` | шаги `prev`/`keep`/`skip`; `write`, `next`, `mark`; доступность по п. 2; `dataOf` — `chosen`/`marks` |
| Класс | `picked-marks.ts` | `toggle`, `same`; `rows` удалён |
| Представление | `questionnaire.view.ts`, `questionnaire-text.ts`, новый `questionnaire-buttons.ts` | пп. 3, 7, 8 |
| Домен | три `*.uc.ts`, `questionnaire.module.test.ts` | `visible: true`; перенос в `visible` |
| Тест-кит | `questionnaire-world.test-kit.ts` | виды `clarify`, `returned`, `returnedMultiple`, первый вопрос; отказы 3 новых ошибок |

## Было → станет

| Что | Было | Станет |
|---|---|---|
| Метка отмеченного | «✅ » в подписи строки (`picked-marks.ts`) | уходит; `[x]`/`✓` строит представление из `chosen` |
| `picked` пустой | выбрасывается из адреса (`scode.ts:69`) | `[]` сохраняется; `undefined` = «не правили» |
| «След.» множественного без отметок | отключена с заметкой (`NOTHING_MARKED`) | скрыта |
| «След.» с прежним ответом | нет | `keep` → `keepAnswer` |
| «◀️ Пред.» | нет | `prev` → `goBack`; скрыта без `hasPrevious` |
| Уточнение | нет | `write` → `answer` / `skip` → `skipClarification` |
| Подписи кнопок вариантов | полный текст (обрезка по 64) | цифры (+ «•»/«✓»), ряд `digits`; текст — в списке |
| Автокнопка «Назад» | есть при непустом пути | не выводится нигде |
| «Пред.» и «След.» | «След.» колонкой | один ряд `nav`; «Прервать» — отдельный ряд |
| Приписка вида | только у множественного/текстового | у всех видов; Лайкерт — как одиночный |
| Текст вопроса | заголовок и текст | + список, приписка, уточнение, прежний ответ |
| Три новых UC | скрыты | `visible: true` |

## Сохраняемое поведение

- Исходы `pick`/`write`/`accept`/`begin`/`finish`/`leave`/`abandon`/`reconsider`/`decline` и подтверждения — прежние; `INVALID_ANSWER` у поля `text`; гонки перехвачены перечитыванием без отказа.
- Один `getRespondentView` на открытие; `write` на экране — не кнопка (текст сразу).
- Старый снимок беседы с `picked`/`marks` читается; старая кнопка — «кнопка устарела» (ревизия).
- Состав модуля закреплён `platform/domain/src/questionnaire/questionnaire.module.test.ts` (перечень `visible`/`hidden`). `backend/questionnaire/src/questionnaire.module.test.ts` видимость не закрепляет. `runners/assembly/tests/u7-app*.test.ts` — Ф4.
- Снимки других экранов (`.snap`) не меняются.

## Судьба тестов (TST-08, модуль целиком)

| Файл | Решение (что защищал → где покрыто) |
|---|---|
| `logic/.../picked-marks.test.ts` | `toggle` (3 теста) — оставить. «Подписи строк» (2 теста) — удалить: защищали метку «✅ » (отменено); отметка — `chosen` (тест кода экрана) и `[x]`/`✓` (тест представления) |
| `questionnaire.scode.test.ts` | таблицу доступности переписать (множественный без отметок — `['abandon','mark']`; новые строки: возврат одиночного, возврат множественного, шаг уточнения, первый вопрос без `prev`). Удалить: «данные: строки отметок … ✅» (→ тест `chosen`), «След. до первой отметки отключена» (→ таблица). Переписать: «отметка — переход…» (снята последняя → `picked: []`, база — прежний ответ). Добавить: `keep`, `prev`, `skip`, уточнение через `write`, `next` ↔ `keep` по совпадению набора, гонка трёх новых отказов `test.each`. Остальное оставить |
| `questionnaire.view.test.ts` | «запасные фразы» — оставить. Два теста «кнопки беседы» — переписать: ряды цифр и навигации, подписи цифр с метками, нет `back`, `write`, `disabled`. Добавить: список одиночного/множественного/Лайкерта, шаг, прежний ответ, обрезка длинного уточнения |
| `open-school-bot-questionnaire.test.ts` | нажатия — цифры. «шкала Лайкерта — колонкой» — переписать: клавиатура реальным манифестом — ряд из 5 цифр, ряд навигации, «Прервать» отдельно (единственный тест формы клавиатуры на живом Def). «серия отметок не растит путь: «Назад»…» — переписать: автокнопки нет. «повтор нажатия на прошлый вопрос» — оставить (цифры). `/help`: список скрытых действий + `prev`, `keep`, `skip` |
| `wish-questionnaire.e2e.test.ts` | только адаптация: `answerAll` цифрами; «Назад» → `/back` |
| `open-school-bot.preview.test.ts` + `.snap` | + `other`, `otherMultiple`, `clarify`, `returned`, `returnedMultiple`; снимки существующих пересоздать |
| `questionnaire.module.test.ts` (домен) | перенос трёх UC в `visible`, название теста |
| `open-school-bot-views.test.ts` (CH-01) | оставить: ловит обрезку по новым примерам |
| `*.ncode.test.ts` анкеты, `owner-course.test.ts`, `reminder-data.test.ts` | не затронуты |

Дублей вне границ нет. Недоступность «Пред.» на первом вопросе проверяется один раз — на уровне кода экрана; бот-тесты решения кода не повторяют (TST-08).

## Шаги по ролям

0. `dmg-ui-author` — скелет: манифест (3 действия, `catches`, `chosen`, описание `picked`), `visible: true` у трёх UC — чтобы red-тесты компилировались. Примеры и код экрана не трогает.
1. `dmg-test-designer` (red): тесты кода экрана, представления, бот-уровня, список примеров preview, домен-тест видимости, test-kit; пересмотр по таблице; запуск — красные.
2. `dmg-ui-author` (green): код экрана, данные, представление, примеры, снимки; адаптация e2e; `bun run scripts/agent-gate.ts`.
3. `dmg-reviewer` — один круг. Другие роли не нужны; документы — Ф4.

## Критерии приёмки

1. Манифест: действия `prev`, `keep`, `skip` с UC `goBack`, `keepAnswer`, `skipClarification`; в `catches` три новые ошибки; у трёх UC `visible: true`; домен-тест видимости перенесён; `bun run arch:check` без UI-11/UI-12/UI-14/UI-26/UI-38.
2. `prev` скрыт на первом вопросе, в приглашении (`intro`, `invited`), в итоге и в закрытой анкете; виден при `hasPrevious`.
3. `next` скрыт без отметок и при наборе, равном прежнему; `keep` виден при прежнем ответе без правок и при равенстве набора; вместе не видны.
4. Код экрана: `picked: undefined` и `picked: []` различаются (адрес с `[]` сохраняется); база `mark` на возврате — прежний ответ; `chosen` — по п. 4; метки «✅ » нет (`rg "✅ " frontend/questionnaire platform/ui/src/questionnaire` пусто, кроме итогов/исходов).
5. Шаг уточнения: доступны `write`, `skip`, `prev`, `abandon`; `pick`/`mark`/`next`/`keep` скрыты; `write` → один `answer` с текстом; `skip` → `skipClarification`; три новые ошибки и `QUESTION_NOT_CURRENT` перехватываются перечитыванием.
6. Представление: `N. ( )/(•)`, `N. [ ]/[x]`, `подпись: «текст»` с обрезкой длинного уточнения; приписки вида ввода и шага; Лайкерт — тот же вид; нет `history`; нет вариантов `back`, `write`, `disabled`.
7. Кнопки: цифры одним рядом (`digits`, у выбранного «•»/«✓»); `prev` и `next`/`keep`/`skip` одним рядом (`nav`); `abandon` отдельно; на реальной клавиатуре бота — три ряда в этом порядке.
8. Примеры `other`, `otherMultiple`, `clarify`, `returned`, `returnedMultiple`, `longQuestion`: `ExampleLimits` (CH-01) — нарушений нет, подписи кнопок не обрезаны; снимки обновлены.
9. Бот-уровень: нажатия цифрами; автокнопки «Назад» на экране анкеты нет (тест); `/help` на первом вопросе не показывает `prev`/`keep`/`skip`; e2e `wish-questionnaire` зелёный.
10. `bun run check`, `bun run arch:check`, `bun run graph` зелёные; узлы и рёбра — в отчёт (ориентир ~602 / ~1023–1026 при 599/1014 до); таблица «Удалённые тесты» по «Судьбе тестов»; рост числа тестов без нового поведения объясняется.

## Правила

UI-11, UI-12, UI-13, UI-14, UI-15, UI-20, UI-21, UI-26, UI-38 (`dmg-ui`); CH-01 (`ExampleLimits`); D-UI-51/52/53/148/154 (пакет); TST-01, TST-04, TST-08, TST-09; CODE-01, CODE-02, CODE-04; классы с зоной ответственности, свободные функции — только с обоснованием.

## Внешние зависимости

- Домен Ф2: `getRespondentView.question.{answer, options[].withText, clarifying, hasPrevious}`; UC `goBack`, `skipClarification`, `keepAnswer` (`{ questionnaireId, questionCode }`); ошибки `NO_PREVIOUS_QUESTION`, `CLARIFICATION_NOT_PENDING`, `NO_ANSWER_TO_KEEP`, `QUESTION_NOT_CURRENT`.
- `dmg-ui` 0.21.1: `ViewRows.join` берёт строки по имени (D-UI-148, D-UI-154), `ScreenPresenter`, `ExampleLimits`, `TextBuilder.italic/line/paragraph`. Новых `dependsOn` нет, чужих контрактов не меняем.

## Долг

Не гасит, мостов не добавляет.

## Риски

- **Окно Ф2–Ф3:** ветка не выкатывается до конца Ф3.
- `bun run check` красный, пока не адаптированы бот-тесты (расхождение 1) — в этой же фазе.
- **Граф:** +3 узла (`prev`, `keep`, `skip`), рёбра +9–12; точное — `bun run graph`.
- Метка «•»/«✓» на кнопке меняет подпись при каждом нажатии — ревизия растёт штатно.
- Пересоздание снимков — только строки анкеты; чужие `.snap` не должны меняться.

## Решения оркестратора

Открытые вопросы черновика решены как очевидные (`conductor/architecture/questions.md` § 2), 2026-12-08:

1. **Текстовый ответ и уточнение — следующий вопрос новым сообщением** (расхождение 5). Принято поведение пакета: правка сообщения выше текста человека ушла бы вверх, её не видно (D-UI-51, «Отвергнуто»). Р-3 действует для нажатий. Отразить в e2e Ф4 и в концепции модуля (Ф4). Переиграть — правка `dmg-ui`, отдельный трек.
2. **`/back` уводит с экрана анкеты без прерывания** (расхождение 7). Принято: команды нет в меню бота (`OPEN_SCHOOL_BOT_RESERVED_COMMANDS` — только `cancel`, `help`, `link`), набрать её можно только вручную; анкета остаётся в работе, данные не теряются. Р-6 говорит о кнопке, кнопку гасит представление. Переиграть — опция экрана «без пути» в `dmg-ui`, кандидат в `discussion.md` пакета при «Хвостах приёмки».
3. **Уточнение и прежний текстовый ответ в последнем сообщении места снимка беседы** (`data/conversations/`, в бэкапе). Принято: человек видит то же в чате, а сами ответы уже лежат в записи анкеты (`data/questionnaires/`, тот же бэкап) — нового класса данных нет. Переиграть — убрать прежний текстовый ответ из сообщения (одна правка `QuestionnaireText`).

## Отчёты ролей

### `dmg-ui-author` — скелет (Sonnet, 2026-12-08)

Манифест: действия `prev` («◀️ Пред.»), `keep` («След. ▶️»), `skip` («⏭️ Пропустить») с `description` и `hint`; порядок по решению 7; три ошибки в `catches`; описание `params.picked`. `chosen` — `v.pipe(F.sensitive(…), v.description(…))`. Заглушки шагов `prev`/`keep`/`skip` в коде экрана (`command`, `done`/`caught` → `opened(params)`). `visible: true` у трёх UC. tsc — чисто, `arch:check` — 0. Гейт оркестратора: 1121/12 — красные ожидаемо (перечень `visible`, доступность, 10 снимков preview, 2 бот-теста).

### `dmg-test-designer` — red (Sonnet `high`, 2026-12-08)

- Файлы: test-kit (`returned`, `returnedMultiple`, `returnedText`, `clarify(single|multiple)`, `EXPERIENCE_OTHER`, `TOPICS_OTHER`, отказы `noPrevious`/`notPending`/`noAnswer`; `multiple()`/`text()` — с `hasPrevious`), `questionnaire.scode.test.ts`, `picked-marks.test.ts`, `questionnaire.view.test.ts` (переписан), домен `questionnaire.module.test.ts`, `open-school-bot-questionnaire.test.ts`, `open-school-bot.preview.test.ts`, e2e `wish-questionnaire`.
- Сценарии: таблица доступности (17 строк, вкл. `picked: []`, возврат с равным/изменённым набором, шаг уточнения, `intro` с `hasPrevious`); `chosen`/`marks`; `mark` с базой — прежний ответ; `next`/`keep`/`prev`/`skip`/`write` на шаге; гонки трёх новых ошибок и `QUESTION_NOT_CURRENT`; представление — список, приписки, «Другое: «текст»», обрезки, кнопки `digits` (`2•`, `3✓`) и `nav`, нет `back`/`write`/`history`; бот — цифры, нет автокнопки «Назад», Лайкерт на втором вопросе — три ряда, `/help`.
- Удалённые тесты — по «Судьбе тестов» (в `summary.md` в конце фазы).
- Запуск: logic 70/35, chat 5/23, бот 5/9, e2e 5/4, preview 384/15; домен 2/0 (зелёный на скелете). Падения — по существу, не компиляция.
- Допущения: «три ряда» Лайкерта — со второго вопроса (на первом `prev` скрыт); метка на цифре — `2•`/`3✓`; не закреплены: `chosen` без ответа, вытеснение приписки вида припиской шага, порядок «прежний ответ»/приписка. Дублей вне границ нет.

### `dmg-ui-author` — green (Sonnet, 2026-12-08)

- Описание: `MarkRow` без «✅»; `QuestionnaireExamples` — варианты «Другое» (`EXPERIENCE_OTHER_OPTIONS`, `TOPIC_OTHER_OPTIONS`), `question(…, extra)` с `answer`/`clarifying`/`hasPrevious`, `marks` — чистые `{code, label}`; примеры `other`, `otherMultiple`, `clarify`, `returned`, `returnedMultiple`; `hasPrevious` у `multiple`, `multipleMarked`, `text`.
- Код: доступность по решению 2; `mark` — база `picked ?? answer.codes ?? []`, `picked: []` сохраняется; `dataOf` — `chosen`, `marks`; `NOTHING_MARKED` удалён; `PickedMarks` — `rows` удалён, `same` добавлен.
- Канал: `questionnaire.view.ts`, `QuestionnaireText`, новый `QuestionnaireButtons` (фильтр `back`/`write`, цифры с «•»/«✓», ряды `digits`/`nav`).
- Снимки: пересозданы только снимки анкеты (`single`, `multiple`, `multipleMarked`, `scale`, `longQuestion`, `text`), добавлены 5 новых.
- Решения сверх брифа: на шаге уточнения `chosen` множественного = `answer.codes`; без ответа и `picked` ключа `chosen` нет; приписка шага вытесняет приписку вида; порядок — список, «Твой прежний ответ», приписка; уточнение у варианта — только если вариант в `answer.codes`, отмечен и с `withText`; шаг без варианта `withText` — приписка без имени; обрезка 80/200 с «…»; `keep` — у любого вида.
- Гейт автора и оркестратора — зелёный; `arch:check` 0; граф 602/1020 (было 599/1014).

### `dmg-reviewer` — ревью (Opus, 2026-12-08)

Критерии 1–10 и Р-1…Р-8 выполнены; `bun test frontend/questionnaire` 133/0; чужие `.snap` не тронуты; решения автора сверх брифа допустимы; удалённые тесты совпадают с «Судьбой тестов»; дублей вне границ нет.

| Замечание | Severity | Решение оркестратора |
|---|---|---|
| `QuestionnaireText.cut` режет по UTF-16 — эмодзи на границе даёт одинокий суррогат, Telegram отвергнет сообщение | error | исправить: `TextTrimmer` (графемы), тест с эмодзи на границе |
| `view.data === undefined` (`refused`) — `kit.message` с автокнопкой «Назад» | warning | оставить «Назад»: анкета не загружена, уйти без прерывания нечего, а без кнопки человек застрянет; Р-6 защищает от ухода из идущей анкеты. Пояснить в коде |
| примеры `other`/`clarify`/`returned`: «Как ты узнал о школе?» при вариантах опыта | warning | исправить: варианты по образцу spec («Через знакомых», «Инстаграм», «Другое»), уточнение «Telegram-канал»; test-kit — так же |
| дубли таблицы доступности (`act → unavailable`), второй `test.each` с `QUESTION_NOT_CURRENT` | warning | удалить; `QUESTION_NOT_CURRENT` — строкой в первый `CASES` |
| утверждение `available` в «След. с отметками»; `toEqual` клавиатуры в бот-тесте «продолжим»; имя «вид вопроса целиком»; «Оставить» в именах; текст вопроса в view-тесте | info | исправить |
| недостижимая ветка `index === -1` в `QuestionnaireButtons`; JSDoc `QuestionnaireData` без `chosen`; описание `chosen` без шага уточнения; свои типы в `questionnaire-examples.ts`; описание `skip` с «Другое» (Р-4) | info | исправить |
| повторное нажатие той же цифры одиночного на возврате — переответ, уточнение теряется | info | не меняем: решение 4 оркестратора Ф2 |
| кандидат в правило сканера: обрезка текста человека — через `TextTrimmer` | — | в хвосты приёмки (`discussion.md`) |

### `dmg-test-designer` — круг по ревью (Sonnet, 2026-12-08)

Red обрезки: `test.each` (уточнение 80, прежний ответ 200), граница внутри пары `😀`, нет одиноких суррогатов и есть «…» — оба красные. Удалены дубли таблицы доступности (`next` при равном наборе, `prev` на первом вопросе, `pick`/`mark`/`keep`/`next` на шаге уточнения — покрыты строками таблицы), второй `test.each` с `QUESTION_NOT_CURRENT` (строка `keep` + `notCurrent` в первом `CASES`), утверждение `available` и хелпер `actionOf`. Бот «продолжим» — `arrayContaining`. Названия: «След. (оставить, keep)», «Что тебе интересно?», «данные берут `question` из вида целиком». Test-kit: `HEARD_OTHER` («Через знакомых», «Инстаграм», «Другое»), уточнение «Telegram-канал». `bun test frontend/questionnaire runners/u7-bot/src/ui` — 797/2 (только новый тест).

### `dmg-ui-author` — круг по ревью (Sonnet, 2026-12-08)

Обрезка — `TextTrimmer` целыми графемами, `QuestionnaireText.of(data, unit)` с единицей `kit.capabilities.textWithOptions.unit`; ветка `refused` — комментарий; примеры `other`/`clarify`/`returned` — `HEARD_OTHER_OPTIONS`, уточнение «Telegram-канал» (`EXPERIENCE_OTHER_OPTIONS` удалена, `OTHER_OPTION` — `as const`); типы примеров — из контракта (`RespondentQuestion`); `QuestionnaireButtons` без ветки `index === -1`; JSDoc и `description` `chosen`; `description` `skip` — «Пропускает уточнение выбранного варианта.». Снимки — только анкеты. Гейт зелёный, `arch:check` 0, граф 602/1020.

### `dmg-reviewer` — повторное ревью круга (Opus, 2026-12-08)

Все решения таблицы выполнены, новых дефектов нет; можно коммитить. Мелочи (minor): тест с эмодзи ловит только `slice(0, max-1)` — по две строки на предел (`max-2`, `max-1`); одинаковые имена двух строк `keep` в `CASES`; «Оставить» в имени теста `/help` — исправлены тест-дизайнером. Комментарий ветки `refused` тяжеловат — оставлен (смысл передан).
