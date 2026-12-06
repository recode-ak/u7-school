# Бриф среза: mentoring-dmg-ui / Ф4 «Модуль UI `mentoring` — «Мои потоки», итог и снятие, история шагов»

Черновик `dmg-tech-lead` (Sonnet `high`), 2026-12-06, до реализации Ф1–Ф3 (их брифы — контракт); приёмка — Opus (оркестратор) с поправками по решениям Нурболата:
- **Р-16/Р-21:** итог и его смена — оба с подтверждением, о смене студенту приходит сообщение (событие Д-7 Ф1, уведомление Ф3) → один комплект из трёх итогов с `confirm`, а не два;
- **Р-20:** история шагов публичная → экран истории доступен всем, кнопка «📜 История шагов» — на общем экране прогресса у всех аудиторий;
- открытый вопрос брифа («студент не узнаёт о смене итога») снят решением Р-21.

`gen ui-module mentoring` при разведке запретил классификатор — автор запускает его сам (dry-run → `--write`); состав файлов ниже — по образцу `learning` и `naming.md`.

## Сверка с кодом после Ф3 (оркестратор, 2026-12-07)

Бриф в силе; уточнения по факту Ф2–Ф3:

1. **`studyProgress`** (`platform/ui/src/learning/shared/study-progress.screen.ts`): действия `result`/`history` — выходы с данными `{ studentId }`, `primary: 'result'`; описания действий и пример `mentorLeft` ещё говорят «только ментору» про историю — Ф4 переписывает (Р-20: история у всех аудиторий, «🎯 Итог» — только `mentor`). Снимки студента и гостя меняются — появляется «📜 История шагов»; это ожидаемо.
2. **Мост:** строки `myStreams` — `bridge.const.ts:172-186` (три экрана), заглушки `result`/`history` — `:198-216` через `MENTOR_MONITOR_CODES` (`bridge.codes.ts`); сам `MENTOR_MONITOR_CODES` остаётся до Ф5, если у него есть другие потребители, иначе — удаляется вместе со строками.
3. **Список студентов Ф3** — сторис `viewStreamStudents` (`platform/ui/src/streams/view-stream-students/`), адрес `{ streamId, page?, showLeft? }`, `leads` → `viewStudentProgress`, `viewStream`. Путь хаба — через карточку потока: `mentorStreams` → `streamCard` → `streamStudents` → `studyProgress` → `studentOutcome`; прямой связи `myStreams` → `viewStreamStudents` не нужно (действия на список в «Моих потоках» нет).
4. **`GetStudentHistoryUcDef`** — уже `allowAll`, `callers: ['user','guest']`, `visible: false` → `true`. `position` несёт `projectTitle`/`lessonTitle`/`stepIndex`/`totalSteps` — подпись «Проект · Урок — шаг k/M» строится без `GetStreamLessonSteps`; комментарий UC («названия шагов экран берёт у `getStreamLessonSteps`») устарел — поправить вместе с `visible`.
5. **Уведомление смены итога** — `studyOutcomeChanged` (Ф3) есть, слова итогов — `OutcomeWords` (`frontend/streams/chat`); экран «Итог» берёт подписи по словарю (решение 3), общие слова — переиспользовать, если совпадают, не копировать.
6. **Red-агенту:** в `open-school-bot.ui-app.test.ts` не писать тесты схемы `params` экранов и перечня состава приложения (TST-09 — ревьюер ловил дважды); состав проверяется графом и `ui-app` сборкой. В коде и тестах — без ссылок на бриф, фазы и решения (ARC-12).

## Расхождения spec и плана с кодом

1. **Нажатия (критерий 2):** «🛠️ Менторинг» (1) → поток (2) → «👥 Студенты» (3) → студент (4) → «🎯 Итог» (5). Критерий уточнён: **четыре нажатия после кнопки меню**; из «🏁» — два (ссылка, «Итог»). Тест считает от «Мои потоки».
2. **Подписи итога — по словарю** `platform/domain/docs/stream.md:47-52`: «✅ Пройден», «🟡 Пройден, но не освоен», «❌ Не пройден», «🚫 Снять с учёбы» («Окончил» словарь отвергает, `:52`; студенту показывается «Пройден» — `study-record-marks.ts`).
3. **Названия шагов в истории:** у `position` нет `lessonId` (`student.types.ts:140-147`), у шага нет названия — строка «Проект · Урок — шаг k/M» (решение 11).
4. **Выход `myStreams` карточки потока и мастера** заменяется на `to` уже в Ф4 (иначе экраны `mentoring` недостижимы, UI-07); Ф5 удаляет остаток (`Routes.mentor`, мост).

## Границы

**Пишем:**
- Описание — `platform/ui/src/mentoring/` (новое): `mentoring.ui-module.ts`; `my-streams/` — `my-streams.story.ts`, `mentor-streams.screen.ts`; `set-student-outcome/` — `set-student-outcome.story.ts`, `student-outcome.screen.ts`; `view-student-history/` — `view-student-history.story.ts`, `student-history.screen.ts`; экспорты в `platform/ui/src/index.ts` (`// gen:exports`), модуль в `open-school-ui.set.ts`.
- Код — `frontend/mentoring/logic` (`@u7-scl/fe-mentoring`): `.scode`, `mentoring-codes.ts`, тесты, `mentoring-world.test-kit.ts` (образец `learning-world.test-kit.ts`).
- Канал — `frontend/mentoring/chat` (`@u7-scl/fe-mentoring-chat`): `.view`, реестр `mentoringChatViews`.
- Оболочка — `runners/u7-bot/src/ui/`: `open-school-bot.ui-app.ts` (+3 сторис), `open-school-bot-codes.ts`, `open-school-bot-views.ts`, `package.json` раннера, тесты `*.ui-app.test.ts`, `*.preview.test.ts`, `*-views.test.ts`.
- Мост — `runners/u7-bot/src/bridge/`: `bridge.const.ts` (строки `myStreams` и заглушки Ф2 `result`/`history` удаляются; `mainMenu` экрана `mentorStreams` — новая строка), `bridge.codes.ts`, тесты `bridge.const.test.ts`, `legacy-exits.test.ts`.
- `learning` (результат Ф2): «🎯 Итог» и «📜 История шагов» на `studyProgress` получают `to` вместо выходов; «📜 История шагов» — всем аудиториям (Р-20); `viewStudentProgress` — `leads` и исходы; `.scode` и тест.
- `streams`: действия `myStreams` экранов `streamCard`, `streamModulePick`, `streamCreate` получают `to`; исходы и выходы `myStreams` убираются (`view-stream.story.ts`, `new-stream.story.ts`); три `.scode` и тесты.
- Домен: `GetStudentHistoryUcDef.visible: true` (экран-потребитель появляется здесь, UI-11).
- E2E — `tests/e2e/mentoring.e2e.test.ts` (новый), `streams-create.e2e.test.ts:187-193`.

**Не трогаем:** `controllers/mentor/**`, `Routes.mentor`, `mentor-stream-codes.ts`, `create-ui-app.ts`, меню — Ф5; прочий домен и `backend/stream`; список студентов, «🏁», уведомления — Ф3; `dmg-core`/`dmg-ui`, `data/`, `dependsOn`, `entries` приложения.

## Решения брифа

| # | Решение | Основание |
|---|---|---|
| 1 | Три сторис: `myStreams` («Мои потоки»), `setStudentOutcome` («Итог»), `viewStudentHistory` («История шагов»); экраны `mentorStreams`, `studentOutcome`, `studentHistory`. | Из чужого модуля `to` — только на `start` сторис (UI-03, UI-36); экран в чужую сторис не вставить (UI-35) |
| 2 | Адрес `studentOutcome` и `studentHistory` — `{ streamId, studentId }` (образец `removeCandidate`), у истории + `page`. `streamId` — из `data.streamId` экрана `studyProgress`. | Чужая запись — `NOT_FOUND` домена (`complete-student.uc.ts:30`) |
| 3 | Подписи итога — по словарю (расхождение 2); строка «Сейчас: …» — те же слова, что у студента. | Единые слова |
| 4 | **Итог — один комплект из трёх действий, у каждого `confirm` «Студент получит сообщение об итоге»** (и при постановке, и при смене — Р-16, Р-21). Заголовок «Итог» или «Сменить итог» (признак `student.outcome.category === 'completed'`, D-72), при смене — строка «Сейчас: …». | Р-16, Р-21 |
| 5 | Кнопку текущего итога не отключаем: повтор — штатный `ok` без события (`student.ar.ts:515`). | — |
| 6 | **Доступность — по `GetStreamUcDef.canManage` и признакам `StudentView`.** Нет прав — все действия `hidden`, остаётся «⬅️ К студенту». Зачислен (`enrolled`) — итоги `disabled` с причиной `NOT_COMPLETABLE.label`. Выбыл — все четыре `disabled`. Есть итог — «🚫 Снять» `disabled` с `NOT_STUDYING.label`. Граница — Policy UC (`canComplete`, `canMarkAbandoned`), `hidden` её не заменяет. | `student.ar.ts:483,510`; организатор — `canManage = false` (Р-4) |
| 7 | Снятие — только `cause: 'by_mentor'`, `confirm`: «Студент будет исключён из группы студентов и получит сообщение». | Р-7, Р-15 |
| 8 | После успеха — `to` на `studyProgress { studentId }` (перечитывается). Отказы `NOT_COMPLETABLE`, `NOT_STUDYING`, `NOT_FOUND` — `catches`, тот же адрес перечитан, текст отказа — в виде. Плашки «✅ Студент завершён» нет. | Р-7 |
| 9 | **«Мои потоки»:** `ListStreams` с `mentorId` субъекта. Фильтр — `filter` в адресе: `live` (набор + идёт, по умолчанию), `completed`, `archived`, `all`; четыре переключателя, текущий `disabled`. Страница — `page`, 8 строк. | `live` — два чтения с `status` (D-72); CH-01 |
| 10 | Действия «Мои потоки»: `open` (строка → карточка потока), `create` («➕ Создать поток» → `streamModulePick`), `mainMenu` (выход, строка в `LEGACY_EXIT_CODES`, пока меню старое). Пусто — «Потоков, которые ты ведёшь, пока нет» и `create`. Админ — как есть (Р-18). | — |
| 11 | **История шагов (публичная, Р-20):** `GetStudentHistory` + `GetStream` (название) + `GetUsersByIds` (имя). По 10 шагов, свежие сверху, `prev`/`next` (образец `reviewHub`). Строка: «Проект · Урок — шаг k/M», выдан → пройден, время на шаг; `credited` — «☑️ зачтён синхронизацией», без времени; не пройден — «выдан …, ещё не пройден»; нет `position` — «шаг убран из программы». Даты — зона места. Тексты — по D-OS-10 (факт, без оценки). | Названия шагов через `GetStreamLessonSteps` отвергнуты: нет `lessonId` |
| 12 | Заголовки проекта и урока очищаются тем же префиксом уровня, что в `learning` (`ProgramTitle`); второй потребитель — вынести стиль в `fe-app` отдельным коммитом, не копировать. | D-OS-8 «общее двух модулей» |
| 13 | Права на экране — из ответов UC (`canManage`); `access` и `rules` сторис не объявляем. | В проекте `access` не используется |

## Читаемость графа

- **Входы:** «Мои потоки» — `myStreams` карточки потока и двух экранов мастера (`leads`: `viewStream`, `newStream` → `myStreams`); меню — Ф5 через мост. «Итог» и «История» — действия `studyProgress` (`viewStudentProgress.leads` → обе). Внутри — `myStreams.leads` → `viewStream`, `newStream`; обе новые сторис → `viewStudentProgress`.
- **Общий экран** `studyProgress` — один узел.
- **Риск UI-37:** источники `mentoring` — `learning` и `streams` (два) — проходит; если упадёт — корневая сторис `myStreams` и вход приложения. **`arch:check` — сразу после каркаса, до экранов.**
- **Граф не покажет:** `hidden`/`disabled` по `canManage` и записи — примеры и тест загрузки; вход меню (Ф5).
- Узлы и рёбра до/после — в отчёт автора.

## Шаги

1. **`dmg-test-designer` (Sonnet `high`), red** — на `RuntimeKit`:
   - `mentorStreams`: `live` — два чтения `ListStreams`, прочие — одно; только потоки субъекта; пусто; страницы, за концом — последняя; текущий переключатель `disabled`; `open` → карточка, `create` → `streamModulePick`;
   - `studentOutcome`: ментор потока и админ — действия; организатор, чужой ментор, студент, гость — `hidden`, скрытое не исполняется; каждый итог с `confirm`, команда `completeStudent` с `outcome`; заголовок «Итог»/«Сменить итог» и «Сейчас: …»; выбывший / зачислен / есть итог — `disabled` с причиной; снятие — `markAbandoned` `by_mentor` с `confirm`; отказы — текстом, адрес перечитан; после успеха — `studyProgress`;
   - `studentHistory`: доступна гостю и студенту (публично); свежие сверху, страницы, `credited`, не пройден, нет `position`, нет `studyMs`; пусто;
   - тест переходов: от «Мои потоки» до «Итога» — 4 нажатия, от карточки студента — 1; e2e `mentoring.e2e.test.ts`;
   - мост (строк `myStreams` и заглушек Ф2 нет, `mainMenu` есть), состав приложения, снимки.
2. **`dmg-ui-author` (Sonnet):** каркас `bun run gen ui-module mentoring runners/u7-bot` (dry-run → `--write`), `bun install`, `scripts` и зависимости по образцу `frontend/school/*`; экраны, сторис, `.scode`, `.view`, реестры; правки `learning` и `streams`; оболочка; логика комплекта и доступности — отдельным классом.
3. **flash (после red, по образцу):** примеры и снимки, перенос тестов, строки моста.
4. **`dmg-data-keeper`:** снимки `data/conversations/` и ссылки `data/links/` с выходом `myStreams` и заглушками Ф2 — на фикстурах: беседа не падает, старый выход мягко отвергается.
5. **`dmg-security-auditor` (Opus):** итог и снятие чужого потока (подмена `streamId`/`studentId` — `NOT_FOUND`); организатор без действий; скрытое не исполняется; публичное чтение истории и прогресса — без утечки действий.
6. **`dmg-reviewer` (Opus):** сверка с `wish` и `learning`; D-72; граф.

## Было → станет (ментор)

| Что | Было | Станет |
|---|---|---|
| Вход | «Инструменты ментора» → «Мои потоки» | «🛠️ Менторинг» → сразу «Мои потоки» (меню — Ф5) |
| «➕ Создать поток» | в подменю | кнопка в «Моих потоках» |
| Фильтр | два переключателя | один выбор: набор и идёт / завершённые / архив / все; страницы |
| Итог из списка | ⛔ / ✅ / 🔄 в строке | список → карточка → «🎯 Итог» |
| Выбор итога | «Выберите исход» → подтверждение каждого | один экран, подтверждение каждого итога («студент получит сообщение») |
| Смена итога | молча для студента | студенту сообщение (Р-21, уведомление — Ф3) |
| Подписи | «окончил», «🔴 забросил», «↩️» | «Пройден», «Пройден, но не освоен», «Не пройден», «Снять с учёбы» |
| Снятие | ⛔ как `inactivity`; «🔴 забросил» молча | только `by_mentor`, с подтверждением, студенту сообщение |
| Итог выбывшему, снятие после итога | отказ домена после нажатия | действия отключены с причиной |
| История шагов | «🚧 ещё не реализована» | экран, публичный: даты, время на шаг, «зачтён» (D-DEBT-5) |
| Результат | плашка + список | карточка студента с новым статусом |
| Доступ | кнопка по `isSchoolMentor() \|\| isAdmin()` | действия — `canManage`; организатор без действий (Р-4) |

## Сохраняемое поведение

- Смена итога сбрасывает выбор «что дальше» (`student.ar.ts:507-537`).
- Отказы — текстом `label` ошибки, экран перечитывается.
- «Мои потоки» у админа без своих потоков — пусто (`admin.e2e.test.ts:229`, Р-18).
- Тесты состава (`grep` по `*.test.ts`): `open-school-bot.ui-app.test.ts`, `open-school-bot.preview.test.ts` и снимки, `open-school-bot-views.test.ts`, `open-school-bot-story.test.ts`, `open-school-bot-screens.test.ts`, `bridge.const.test.ts`, `legacy-exits.test.ts`, scode-тесты `streamCard`/`streamModulePick`/`streamCreate`, `study-progress.scode.test.ts`/`.view.test.ts`, `learning-bridge-controller.test.ts`, `learning-bridge.e2e.test.ts`, `scripts/arch-check.test.ts`, `scripts/ui-code-scanner.test.ts`, `scripts/ui-file-names.test.ts`.

### Судьба тестов (TST-08)

| Тест | Решение | Что защищал → где покрыто |
|---|---|---|
| строки `myStreams` в `legacy-exits.test.ts:123-150`, `bridge.const.test.ts` | удалить | выход в старый список отменён → scode-тесты `myStreams` карточки и мастера |
| заглушки `result`/`history` (Ф2): `legacy-exits`, `bridge.const`, `learning-bridge`, e2e | удалить | → тесты `to` и e2e `mentoring` |
| scode `streamCard`, `streamModulePick`, `streamCreate` | переписать | «`myStreams` — выход» → «ведёт на `mentorStreams`» |
| `streams-create.e2e.test.ts:187-193` | переписать | старый список → новый экран |
| `stream-lifecycle.e2e`, `admin.e2e` (путь через старое подменю) | оставить | до Ф5 |
| `controllers/mentor/**` | не трогаем | Ф5 |

## Внешние зависимости

- Читаем и вызываем (`stream`/`user`, без новых `dependsOn`): `ListStreamsUcDef`, `GetStreamUcDef`, `GetUsersByIdsUcDef`, `GetStudentProgressUcDef`, `CompleteStudentUcDef`, `MarkAbandonedUcDef`, `GetStudentHistoryUcDef`.
- Побочные эффекты (D-41): уведомления студенту — события домена (`completed`, смена итога — Д-7, `abandoned`), UI `mentoring` чужого не вызывает.
- Входящие: `learning.studyProgress` → `studentOutcome`, `studentHistory`; `streams.streamCard`, `streamModulePick`, `streamCreate` → `mentorStreams`. Исходящие: `streamCard`, `streamModulePick`, `studyProgress`.

## Правила (ID)

UI-01…UI-09, UI-11, UI-16, UI-20…UI-25, UI-28…UI-37 (`node_modules/dmg-ui/docs/reference/rules.md`); NM-01; CH-01; D-72, DOM-18, ERR-07, TST-08; классы с зоной ответственности, типы в `*.types.ts`; нет `legacy-ui`, `MdText`, `init(resolve)`, `!`-полей, `AsyncLocalStorage`.

## Документы

`dmg-core`/`dmg-ui` не правятся. Проект: D-DEBT-5 — закрыть по итогу Ф4 (оркестратор); `controller-to-dmg-ui.md`, `controllers-transition.md`, `deferred-features.md` §3, `release-check.md` — Ф6.

## Критерии приёмки

1. `check`, `arch:check` (UI-37, UI-07), `dmg:check`, `graph` зелёные; узлы и рёбра до/после.
2. `grep` по `platform/ui/src/mentoring`, `frontend/mentoring` пуст по `legacy-ui`, `MdText`, `init(resolve)`, `AsyncLocalStorage`, `history:`, «🚧».
3. От «Мои потоки» — четыре нажатия до «Итога»; от карточки студента — одно; e2e `mentoring` зелёный.
4. Каждый итог и снятие — с подтверждением; снятие всегда `by_mentor`; тесты на каждый отказ.
5. Доступ: ментор потока и админ — действия; организатор, чужой ментор, студент, гость — нет, скрытое не исполняется.
6. История: публичная; даты, время на шаг, «зачтён», страницы; заглушки `history:*` нет.
7. «Мои потоки»: `live` — два чтения, прочие — одно; чужих нет; админ без своих — пусто.
8. Выходы `myStreams` заменены на `to`; строк `myStreams` и заглушек Ф2 в `LEGACY_EXIT_CODES` нет.
9. Снимки на каждый пример (ФР-9), CH-01; вердикты `dmg-data-keeper`, `dmg-security-auditor`.
10. Тесты базовой линии зелёные либо по таблице TST-08.

## Red — отчёт `dmg-test-designer` (Sonnet `high`, ≈348k, 14 мин)

27 red по существу (13 `study-progress`, по 1 — `stream-card`, `stream-module-pick`, `stream-create`, домен `GetStudentHistory`; 3 переписанных e2e; 7 нового e2e `mentoring`); по импорту — 3 файла новых экранов (≈117 тестов) и `legacy-exits.test.ts` (на копии без импорта — 5 red по существу). Зелёная сторона новых экранов не проверена (заглушку отклонил классификатор) — опечатки в ожиданиях возможны, автор эскалирует.

Файлы: новые — `frontend/mentoring/logic/src/{mentoring-world,mentoring-test-set}.test-kit.ts`, `my-streams/mentor-streams.scode.test.ts`, `set-student-outcome/student-outcome.scode.test.ts`, `view-student-history/student-history.scode.test.ts`, `runners/u7-bot/tests/e2e/mentoring.e2e.test.ts`; изменённые — `study-progress.scode.test.ts`, `stream-card`/`stream-module-pick`/`stream-create.scode.test.ts`, `stream.module.student.test.ts`, `legacy-exits.test.ts`, e2e `streams-create`, `mentor-management`, `study-hub` (последние два — вне списка брифа: ждали старый список и отсутствие «📜 История шагов» у студента).

Допущения (имена и данные) — для автора: `mentorStreams` — адрес `{ filter?, page? }` (страница с нуля, канонический адрес без умолчаний), данные `{ filter, streams: { streamId, label }[], page, pages }`, действия `open`, `create`, `live`, `completed`, `archived`, `all`, `prev`, `next`, `mainMenu`; `studentOutcome` — адрес `{ streamId, studentId }`, данные `{ streamTitle, studentName?, current? }`, действия `advanced`, `notAdvanced`, `unfinished`, `abandon`, `toStudent`, отказы через `catches` с тем же адресом (образец `remove-candidate`); `studentHistory` — адрес `{ streamId, studentId, page? }`, данные `{ streamTitle, studentName?, steps, page, pages }`, шаг `{ place?, issuedAt, completedAt?, studyMs?, credited }`, действия `prev`, `next`, `toStudent`.

Для автора и аудитора: тест «дерево приложения» в `open-school-bot.ui-app.test.ts` (≈60–140) упадёт от новых связей — переписать механически или удалить, если дерево покрывает граф (TST-09); примеры, снимки и тесты видов `chat` — за автором. `GetStudentProgress` не сверяет `streamId` адреса с потоком записи: `canManage` берётся по адресному потоку — автор вправе проверить `student.streamId === params.streamId` при загрузке (аудитор Ф5).

TST-08 (удалено и переписано): строки `myStreams` и `result`/`history` в `legacy-exits` → один `test.each` «старый выход не принят» (5 случаев) + scode `to`; `study-progress` «history скрыта студенту и гостю» → показ всем (Р-20); scode трёх экранов `streams` «`myStreams` — выход» → `to mentorStreams`; `visible: false` → `true`; `bridge.const.test.ts` — без правок (сверяет с исходами сторис динамически).

## Реализация — отчёт `dmg-ui-author` (Sonnet, ≈314k, 19 мин с правкой)

Каркас `gen ui-module mentoring` (dry-run → `--write`), `arch:check` после каркаса чист (UI-37 прошёл). Экраны `mentorStreams`, `studentOutcome`, `studentHistory`, сторис `myStreams`, `setStudentOutcome`, `viewStudentHistory`; классы `OutcomeAvailability`, `StudentOutcomeStanding`, `StepPlace` (logic), `HistoryStepText`, `StudyDuration` (chat). Примеры 4 + 6 + 5, снимки превью. `studentOutcome` сверяет поток записи с адресом (`NOT_FOUND`, без чтения `getStream`/`getUsersByIds`). Граф 527/881 → 551/925, нарушений нет.

Решения автора (приняты оркестратором): данные `studentOutcome` — `{ streamTitle, studentName?, state, current?, canManage }`, имя только при `canManage`; «Сейчас: …» — подписи действий экрана (`OutcomeWords` в `streams/chat`, импорт запрещён UI-31); имя в истории — через `getStudentProgress`, отказ убирает имя, экран открыт; пустые тексты «Мои потоки» по фильтру; `viewStudentHistory.callers: ['user']`; отказы — `label` ошибки.

Отклонения (приняты): `CompleteStudentUcDef.visible: true` (UI-12); вынос `ProgramTitle`, `StreamStatusMarks`, `RowLabel` в `fe-app` (D-OS-8; документы — оркестратор); удалён тест «дерево приложения» (`ui-app.test.ts`) — связи держат граф и UI-02/07/24/37; правка red «гость — `history`» (противоречила Р-20); `MentoringUiModuleDef` в тест-наборах `learning`/`streams`; + тест «запись другого потока → `NOT_FOUND`».

Тактика оркестратора (меняет решение 6): «🚫 🚫 Снять с учёбы» в снимке (отметка `disabled` канала + эмодзи подписи) → при итоге «Снять» `hidden`, у выбывшего все четыре `hidden` (текст экрана объясняет); у зачисленного итоги `disabled` с причиной. Переиграть — `OutcomeAvailability`.

TST-08: тест «дерево приложения» — что защищал: состав корней и потомков `StoryTree` → где покрыто: граф и `arch:check`; в `student-outcome.scode.test.ts` ожидания `disabled` → `hidden` для итога и выбывшего, «не исполняется» параметризован на три случая.

## Ревью — отчёт `dmg-reviewer` (Opus `high`, ≈208k, 5 мин)

error нет. warning — 6, все TST-08/TST-09 (лишние и дублирующие тесты: состав и `params` в `ui-app.test.ts` — третий раз; перебор ролей без `canManage`; дубли истории, листания, моста) → автору. minor — итог из `outcome.signs`, заголовок по `state`; устаревшие комментарии `fe-app`; противоречие JSDoc «Моих потоков»; порядок зависимостей; точка в `confirm` → автору. Права, чужая запись, `confirm`, `by_mentor`, публичность истории, D-72, D-OS-10, ARC-12, перенос в `fe-app` (байт в байт) — в порядке.

Вопросы ревью — решил оркестратор (очевидное, откат дёшев):
- доступное «🚫 Снять с учёбы» рядом с отключёнными «🚫 ✅ …» выглядит отключённым → подпись «⛔ Снять с учёбы» (словарь `stream.md` значков не задаёт);
- имя на «Итоге» только при `canManage` («Студент: Студент» у остальных) → читать всем (D-OS-10, как прогресс и история);
- значки итога у студента ☑️/⏹ против 🟡/❌ у ментора и в списке (☑️ в истории — «зачтён») → у студента те же ✅ 🟡 ❌ (D-OS-10 «что видят о тебе другие, видишь и ты»).

Хвосты (в `summary-tails`): листание страниц — 4 копии (`mentor-streams`, `student-history`, `stream-students`, `review-hub`) → вынос класса в `fe-app` (D-OS-8), кандидат в Ф4б (листание студентов) или отдельный срез; брифам UI — доступ формулировать как «нет `canManage`», роли — тестам Policy; TST-09 — кандидат в машинную проверку (третий раз).

## Данные — `dmg-data-keeper` (Sonnet, по коду и тестам)

Миграции нет. Снимки `data/conversations/` и ссылки `data/links/` совместимы: экраны и их `params`/`data` те же, меняется цель вариантов (`to` вместо выхода) — после перезапуска старое нажатие даёт «Экран обновился.» (D-UI-46, `tests/data-capsule.test.ts`); вариант старого выхода в мосте — мягкий отказ без передачи (`legacy-exits.test.ts`). Откат: снимок с новым экраном `mentoring` у старого кода — «экран не восстановлен», вход в начало. Бэкап — по общему правилу выкатки.

## Хвосты Ф4 (для `summary-tails.md`)

- **Флап e2e `peer-review-bridge`** «хаб на две страницы … 6» — `JSON Parse error: Invalid number` при чтении `student.json-repo.ts:81` (2026-12-07, перед коммитом брифа Ф4); повтор зелёный. Ловушка K-20261205-o5zt говорит «атомарная запись внедрена (8cc24ff)» — значит, остался неатомарный писатель или гонка иного рода → проверить писателей `students.json` в e2e; кандидат в `conductor/debt/`.
- **Листание страниц — 4 копии** (`mentor-streams`, `student-history`, `stream-students`, `review-hub`) → класс в `fe-app` (D-OS-8, D-OS-11) — в брифе Ф4б.
- **Брифам UI:** доступ формулировать «нет `canManage`», роли — тестам Policy (ревью Ф4, сомнение 2) → строка в гайд брифа (`conductor/architecture/agents.md` или `token-economy.md`).
- **TST-09 в третий раз** — кандидат в машинную проверку (тесты схемы `params` и состава в `*.ui-app.test.ts`).
- **`legacy-exits.test.ts`:** нет кейсов ушедших выходов `streamModulePick`, `streamCreate`, `studyProgress/history` (та же ветка, `dmg-data-keeper`) — не добавлять (TST-08), записать «покрыто веткой».
