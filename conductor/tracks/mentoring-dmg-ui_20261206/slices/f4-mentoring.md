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
