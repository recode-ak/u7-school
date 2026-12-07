# План: `questionnaire-redesign_20261207` — анкета заново на `dmg-ui`

> Черновик фаз — `dmg-tech-lead` (Sonnet, 2026-12-07), сборка и приёмка — Opus, 2026-12-07. Основа — spec, [recon.md](./recon.md), [ux.md](./ux.md) по коду ветки `main-menu-dmg-ui` (после Ф6 меню, `5857ef6`). Ветка `questionnaire-redesign`, рабочая копия `/home/nur/dev/kalki/u7-school-questionnaire`; идёт параллельно ручной проверке и выкатке меню в `main`. Что держит — [spec](./spec.md), «Что держит трек» (кратко: слияние `main-menu-dmg-ui` в `main`; ручная проверка и выкатка меню не держат; перед брифом Ф4 — влить `main`).

[Spec](./spec.md), заготовка. Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), токены — [token-economy.md](../../architecture/token-economy.md), DeepSeek — [deepseek.md](../../architecture/deepseek.md), UI-модуль — [ui/ui-module.md](../../architecture/ui/ui-module.md). Образец — `main-menu-dmg-ui` (spec и итог в `archive/` после его закрытия). Гейт фазы — `bun run check` (с `arch:check`, `dmg:check`), `bun run graph` без нарушений. Коммиты — только файлы трека, явными путями, ветка трека от `main`, без push. Пакеты — `dmg-core` `v0.13.0`, `dmg-ui` `v0.19.0` (сверить в Ф1); правка пакета — только по выводу спайка ([platform-edit.md](../../architecture/platform-edit.md)). Живые данные не трогаем; любое действие с `data/` — вопрос Нурболату без таймаута и `bun run backup` перед ним.

## Модели и усилие

- **Бриф — Sonnet** (`dmg-tech-lead`), **приёмка брифа — Opus**. **Red — Sonnet** (`dmg-test-designer`).
- **Домен — Sonnet** (`dmg-domain-author`); удаление старого контракта — flash по точному списку брифа. **UI — Sonnet** (`dmg-ui-author`). **Flash** — механика: удаление, перенос тестов, примеры и снимки по готовым экранам.
- **Ревью фазы — Opus.** Два красных круга flash по одной причине — шаг на Sonnet; по разным — разбор оркестратора.
- После каждого автора — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии брифа; перед коммитом — полный `bun run check`; расход — «Пилот ролей» `summary.md`.

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 Сверка, база и спайк | Спайк — форму «Вопроса» (Р-11) снимает только запуск | Sonnet `high` | — | спайк Sonnet `high` (код выбрасывается) | Opus (приёмка вывода) |
| Ф2 Домен анкеты | Стандарт — новый контракт агрегата, граница данных | Sonnet `high` | Sonnet `high` | Sonnet | Opus `high`; `dmg-data-keeper` |
| Ф2а Отступление для правил графа (пакеты) | Стандарт — контракт пакета (Р-12, ответ A) | Sonnet `high` | Opus | Opus (правка платформы) | Opus `high`; `documentarian` |
| Ф3 Модуль UI `questionnaire` | Стандарт — новый модуль, форма по спайку | Sonnet `high` | Sonnet `high` | `gen ui-module` и примеры — flash; экраны и уведомления — Sonnet | Opus `high` |
| Ф4 Переключение входа | Стандарт — «Хочу» → «Приглашение», стык с `wish`, e2e на беседе, вычистка старого контракта | Sonnet | Sonnet | Sonnet; удаление — flash | Opus |
| Ф5 Снятие старого механизма | Стандарт — граница доверия: маршрутизация всех апдейтов | Sonnet `high` | Sonnet `high` (TST-08) | удаление — flash; диспетчер и заглушка — Sonnet | Opus `high`; `dmg-security-auditor`, `dmg-data-keeper` |
| Ф6 Машинные проверки | Стандарт — правило без образца | Sonnet | Sonnet (пример нарушения) | Sonnet | Opus |
| Ф7 Документы и итог | По образцу | оркестратор | — | оркестратор; `documentarian` Sonnet | Opus |

Нурболата спрашиваем только о стратегическом (herald, таймаут 180 с, Автопилот); исключение — действия с `data/` (без таймаута).

## Риски

- **Форма «Вопроса» (Р-11, `ux.md` § 6):** поля `ScreenDef` статичны, а вид вопроса — данные пула. Нужны одиночный выбор одним нажатием, ввод сразу без шага «✍️ Ответить», стабильность «из N» при условных вопросах. Возможна правка `dmg-ui` или временная цена в `debt.md` пакета; решает спайк Ф1.
- **Зелёный гейт между Ф2 и Ф4:** старые сторис анкеты живут до Ф4 и зовут `handleAction`, `getCurrent`. Поэтому Ф2 только добавляет новый контракт, а старый удаляется в Ф4 вместе со сторис (решение оркестратора при сборке плана).
- **Версия экрана и повтор нажатия:** замена `stale_answer`. Если `VERSION_CONFLICT` пакета не покрывает «ответ на закрытый вопрос», защита ложится на `answer` (код вопроса в команде). Критерий 3 spec.
- **Снятие моста затрагивает все апдейты** (`UpdateRoutes`, `ChatQueues`, события групп сообщества и студентов, `TelegramGuests`, `/start@бот`, `/persona`, `/log_level`, `hold`). Тесты частично живут на мосте (`*-bridge.e2e`, `bridge-world`, `test-bot-transport`) — судьба по TST-08 в брифе Ф5; ручная проверка на стенде (release-check).
- **Данные:** чтение старых записей `data/questionnaires` без миграции (Р-9) — тестом на фикстуре; перезапись при первой записи агрегата. `data/bot/*` — Р-8, вопрос без таймаута.
- **Состав модулей:** тесты состава (`questionnaire.module.test.ts` ×2, `open-school.app.test.ts`, `wish.module.test.ts` ×2, `u7-app{,.oplog}.test.ts`, `open-school.graph.test.ts`, `questionnaire.events.test.ts`) падают при смене контракта — перечень и судьба в брифах Ф2 и Ф4.
- **Связь UI-модулей:** `courses` → `questionnaire` и `questionnaire` → `courses` (исходы на `courseWish`) — встречные связи; спайк Ф1 проверяет `arch:check` и граф (UI-37, DISC-UI-28); запасной путь — выход с разрешением в сборке.
- **Пулы:** `inviteText` и `cancelWarning` (`platform/domain/src/wish/wish/pools/course.json`) — контент под git; правка не должна ломать снимки `wish`.
- **Уведомления простоя:** число оставшихся вопросов и название курса из `respondentView()` и `ownerInfo` — проверка доступа получателя (`dmg-security-auditor`, Ф5).
- **Выкатка:** остановка бота, `bun run backup`, подтверждение Нурболата; анкет в работе 0 (прод 2026-12-07) — перед выкаткой проверить снова.

---

## Фаза 1: Сверка, база и спайк [checkpoint: 178e4d5]

- [x] Task: Регистрация — ветка `main-menu-dmg-ui` слита в `main` (`045758e`); трек зарегистрирован в `tracks.md` (`[~]`), кандидат снят; `queue.md` — п. 16 в работе, разрешение параллельного трека, п. 17 без снятия `legacy-ui` (Р-1); пометки «болванка» сняты; `metadata.json` — `in_progress`; ветка `questionnaire-redesign` от `main`, рабочая копия `/home/nur/dev/kalki/u7-school-questionnaire` (оркестратор, в `main`) `c072b88`
- [x] Task: Сверка — `bun install` и фикстуры в рабочей копии (`bun run seed:fixtures`, только `data/fixtures`); пути и числа `recon.md` сверены с `main` (`LEGACY_EXIT_CODES` — один выход `courseWish.questionnaire`, `legacy-ui`, мост-контроллеры, `controllers/questionnaire`, числа тестов); раздел «Стык с меню» заготовки (дописан Ф7 меню) и C-DEBT-58 учтены в spec; незапушенные пункты `discussion.md` `dmg-ui` (коммиты `5003573`, `5f754ab`, `f934577`: п. 11, 12, 15, 32–35) — просмотрены на пересечение с треком. **Критерий:** расхождения записаны и внесены в spec до Ф2; `docs --check` зелёный `73451a0`
- [x] Task: Базовая линия — `bun run check`, `CI=true bun test` (число тестов, время), `bun run graph` (узлы, рёбра), версии `dmg-core`/`dmg-ui`; числа — в `summary.md`. **Критерий:** числа записаны, всё зелёное до первой правки `9cce963`
- [x] Task: Бриф-спайк Ф1 (`dmg-tech-lead`) — форма «Вопроса» (Р-11): (1) одно поле на вопрос: `choices` или `text`, вид и `multiple` из чтения анкеты, динамические варианты; один набор действий на вид или динамическое поле; (2) одиночный выбор одним нажатием, без «Итог → ✅ Отправить» (`WizardReplies.single`); (3) экран, сразу открывающий ввод, без шага «✍️ Ответить»; поведение «❌ Отмена» и `/cancel`; (4) устаревшая кнопка и повтор: версия экрана, `VERSION_CONFLICT`, ответ на закрытый вопрос не пишется второй раз; (5) «из N» при условных вопросах; (6) `/start` посреди анкеты → меню и «продолжить ввод» при возврате; (7) переход `courseWish` → «Приглашение» по id и обратно, связь UI-модулей `courses` ↔ `questionnaire`; (8) уведомление `NotificationDef` со ссылкой на экран с параметрами. **Критерий:** на каждый вопрос — ответ «как» или пробел пакета с местом правки — [slices/f1-question-form-spike.md](./slices/f1-question-form-spike.md) `5886fd1`
- [x] Task: Спайк (Sonnet `high`) на копии в scratchpad — только вопросы брифа, код выбрасывается; вывод — в бриф Ф3. **Критерий:** вывод принят оркестратором; пробел пакета — эскалация по `platform-edit.md` или запись в `debt.md` пакета; форма «Вопроса» зафиксирована в spec (Р-11) — правка пакета не нужна; пробелы П-2, П-5…П-7 — в `discussion.md` пакета хвостом Ф7; место экранов — Р-12, вопрос Нурболату до брифа Ф3 `7f8780f`
- [x] Task: Conductor - User Manual Verification 'Фаза 1: Сверка, база и спайк' (Protocol in workflow.md)

**Приёмка:** трек зарегистрирован, spec сверен, базовая линия в `summary.md`, форма «Вопроса» решена.

## Фаза 2: Домен анкеты — новый контракт (ФР-1, ФР-2, Р-5, Р-9) [checkpoint: cc1c2bf]

- [x] Task: Бриф Ф2 (`dmg-tech-lead`) — команда `answer` (код вопроса, коды или текст; проверка `engine.buildValidationSchema`; одна ошибка ответа; повтор на закрытый вопрос не пишется); `view()` — текущий вопрос, N из M, статус, `inviteText`, `completionText`, `cancelWarning`; ответы без черновика в агрегате; `createCourseWish` возвращает id анкеты (Р-5); Лайкерт на новом контракте (Р-2): `answer` и `view()` для `kind: likert`, `sendLikertInvite`/`startByInvite`/`declineInvite`, `invited` и баллы остаются; Job — по видам, как сейчас; старый контракт (`handleAction`, `getCurrent`) **не удаляется** — его снимает Ф4; перечень тестов — «что защищал → где покрыто» (тесты состава модуля); приёмка — Opus. **Критерий:** бриф принят, перечень тестов вне модуля составлен — [slices/f2-questionnaire-domain.md](./slices/f2-questionnaire-domain.md); `view()` занят базой → `respondentView()`/`getRespondentView`, `visible` — в Ф3 `206bb19`
- [x] Task: Red (`dmg-test-designer`) — `answer` по видам (одиночный, множественный, текст; недопустимый код; повтор на закрытый вопрос; чужая анкета; закрытая анкета), `respondentView()` по состояниям, чтение старой записи с `draftAnswers` обоих видов (Р-9), `createCourseWish` возвращает id, Job 3/6/9 ч, Лайкерт: приглашение → `startByInvite` → ответы шкалой через `answer` → баллы, `declineInvite`. **Критерий:** red падают по существу `d9acf83`
- [x] Task: Реализация (`dmg-domain-author` Sonnet). **Критерий:** red зелёные; старые сторис работают; тесты состава модуля обновлены; `bun run check` зелёный — домен `dmg-domain-author`, прикладной слой `dmg-api-author` `d9acf83`
- [x] Task: `dmg-data-keeper` — чтение старых записей `data/questionnaires` (по схеме и фикстурам, живые данные не читать), события `started`/`completed`/`abandoned` для `wish`, ER `confirm-wish`/`abandon-wish`. **Критерий:** вердикт записан — миграция не нужна, `bun run backup` перед выкаткой (бриф, «Данные»)
- [x] Task: Ревью (Opus `high`); гейт. **Критерий:** замечаний «блокирует» нет `5b69542`
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Домен анкеты' (Protocol in workflow.md)

**Приёмка:** критерий 3 (домен) spec; гейт зелёный.

## Фаза 2а: Отступление для правил графа — `dmg-core`/`dmg-ui` (Р-12) [checkpoint: c7d1b78]

Ответ Нурболата на `q_f75g5p9lcv` — A (2026-12-07): обобщить отступление записью долга (D-111) с нарушений импорта на правила графа, чтобы UI-37 модуля `questionnaire` гасилось записью долга. Порядок — [platform-edit.md](../../architecture/platform-edit.md); правка в репо пакетов, коммиты там; push и тег — с подтверждения Нурболата (вопрос без таймаута).

- [x] Task: Бриф Ф2а (`dmg-tech-lead`, Sonnet `high`) — где живут нарушения графа (`dmg-ui` `core/graph/rules/*`, сборка отчёта `arch:check` в `dmg-core`), чем сопоставить нарушение графа с записью долга без `Violation.file` (место — узел графа: модуль/сторис/экран; поле «Место» записи), какие правила разрешают отступление (свойство ID, как D-111: «разрешено везде или нигде» — UI-37 и что ещё), ARC-12 на неснятое и лишнее, решение в `decisions.md` пакета (уточняет D-111), документы (гайд отступлений: «при здравом смысле», пример — вспомогательный модуль у единственного пользователя), версии пакетов; приёмка — Opus. **Критерий:** бриф принят; решение-черновик для `decisions.md` пакета — [slices/f2a-graph-rule-debt.md](./slices/f2a-graph-rule-debt.md): поле «Узел», `GraphFinding`, D-новое / D-UI-новое, `dmg-core` 0.14.0, `dmg-ui` 0.20.0 `e8ae174`
- [x] Task: Red и реализация в пакетах (Opus) — TDD в репо пакета; `bun run check` и `e2e`/`smoke` пакета зелёные; коммиты в репо пакета. **Критерий:** нарушение графа с разрешённым ID снимается записью долга с Местом-узлом; лишняя запись — ARC-12; ID без разрешения — не снимается `dmg-core` `7875b6f`, `fe3d797`, `343df2c` (v0.14.0); `dmg-ui` `23f9c53`, `d4b0a03` (v0.20.0)
- [x] Task: Ревью (Opus `high`) и `documentarian` по документам пакета. **Критерий:** замечаний «блокирует» нет; документы сходятся с кодом — отчёты в брифе; `dmg-ui` без блокеров, minor — правка, R37-5 оставлен
- [x] Task: Выпуск — версии, теги, push пакетов (вопрос Нурболату без таймаута); в u7-school — подъём тегов, `bun install`, `dmg:sync`, `agents:sync`, `bun run check`. **Критерий:** u7-school на новых тегах, `check` зелёный; запись долга под UI-37 — в Ф3 вместе с модулем — `dmg-ui` `v0.20.0` запушен (Нурболат, `q_mqo0mi0pnv`), smoke на теге ok; u7-school: теги `#v0.14.0`/`#v0.20.0` в 28 `package.json`, `dmg:sync`, `agents:sync`, `AGENTS.md:104`, `conductor/debt/README.md` § 2 (поле «Узел»); `check` зелёный (6897/0)
- [x] Task: Conductor - User Manual Verification 'Фаза 2а: Отступление для правил графа' (Protocol in workflow.md) — Автопилот, план проверки — в git note контрольной точки

**Приёмка:** UI-37 гасится записью долга по решению пакета; гейт u7-school зелёный.

## Фаза 3: Модуль UI `questionnaire` (ФР-3, Р-6, Р-10, Р-11) [checkpoint: 0169fca]

- [x] Task: Бриф Ф3 (`dmg-tech-lead`) — `gen ui-module questionnaire` (D-OS-7), сторис «Заполнение анкеты», экраны «Приглашение» и «Вопрос» по форме из спайка, исходы «Завершена», «Прервана», «Передумал» → `courseWish`, подтверждения как свойство действий, `NotificationDef` простоя (3/6/9 ч, ссылки, без «Прервать», тексты на «ты», курс и число оставшихся вопросов), ветка Лайкерта (Р-2: уведомление `invited` со ссылкой, «Начать», пояснение, «Пропустить» с подтверждением, исход «Пропущена», шкала `fieldLayout('row')`), примеры и снимки по видам вопроса и по Лайкерту, связь с `courses`; приёмка — Opus. **Критерий:** бриф принят — [slices/f3-questionnaire-ui.md](./slices/f3-questionnaire-ui.md); связи `courses` → `questionnaire` и записи UI-37 в Ф3 нет (сторис корневая, модуль — раздел) — в Ф4; шкала Лайкерта — `pick` колонкой; Ф3 дописывает `CONVERSATION_EXITS` моста `aa8aa25`
- [x] Task: Red (`dmg-test-designer`) — сценарии экранов по видам вопроса и по Лайкерту, исходы, `/cancel` остаётся на «Вопросе», уведомления (тексты, ссылки, отсутствие «Прервать»), снимки превью. **Критерий:** red падают по существу — 105 тестов после каркаса (flash); после ревью — 83 `d030dff`
- [x] Task: Реализация — каркас и примеры (flash), экраны и уведомления (Sonnet, `dmg-ui-author`); при пробеле пакета — правка `dmg-ui` по `platform-edit.md`. **Критерий:** red зелёные, граф без нарушений (UI-37 не срабатывает; сработала — запись `C-DEBT-новый` в Ф3, решение 4 брифа) — UI-37 нет, граф 597/998, `check` 6997/0 `d030dff`
- [x] Task: Ревью (Opus `high`); гейт. **Критерий:** замечаний «блокирует» нет — блокеров нет; 5 major (лишние тесты) и minor исправлены одним кругом `d030dff`
- [x] Task: Conductor - User Manual Verification 'Фаза 3: Модуль UI questionnaire' (Protocol in workflow.md) — Автопилот, план проверки — в git note контрольной точки

**Приёмка:** критерии 2 (экраны), 4 spec; гейт зелёный.

## Фаза 4: Переключение входа и вычистка старого контракта (ФР-1, ФР-4, ФР-6, Р-2, Р-3, Р-5) [checkpoint: 293becb]

- [x] Task: Бриф Ф4 (`dmg-tech-lead`) — `courseWish`: «Хочу» → «Приглашение» по id, «Продолжить анкету» → «Вопрос» (чтение `getQuestionnairesByUser` с `ownerInfo` `wish`); снятие выхода `courseWish.questionnaire` из `LEGACY_EXIT_CODES`, `Routes.questionnaire`, `QUESTIONNAIRE_PATH` в `UpdateRoutes`, старых сторис (`controllers/questionnaire/`, `ui-spec.md`), уведомления по `started`; вычистка домена: `handleAction` и виды ответа фронта, `draftAnswers`, `toggleDraftAnswer`, `getCurrent`, `questionnaire-screen.ts`; Лайкерт не удаляется (Р-2); пулы `inviteText`, `cancelWarning` (Р-6); e2e анкеты на беседе (`questionnaire-ux`, `questionnaire-events`, `wish-questionnaire`) и тесты Лайкерта на старом контракте — перенос на `answer`/`getRespondentView` по TST-08; связь `courses` → `questionnaire` (`leads` у `browseCourses`/`wishCourse`, `to` у `courseCard.want`, `courseWish.want`, «Продолжить анкету») и запись `C-DEBT-новый` под UI-37 (шаблон и критерии — бриф Ф2а, «u7-school после выпуска»: UI-37 исчезает с записью, без записи возвращается, второй источник — ARC-12); снятие старых подписчиков событий анкеты (`FillStory`, `InviteStory` — дубль доставки с уведомлениями Ф3); судьба `RespondentView.cancelWarning` (Р-6); `WishQuestionnaireOwner` через контракт `wish` или `OwnerCourse` UI (бриф Ф3, «Сомнение»); приёмка — Opus. **Критерий:** бриф принят — [slices/f4-entry-switch.md](./slices/f4-entry-switch.md); H7-1 — меню не меняется (`q_ygi7w7sgg4`, C); `controllers/` удаляется в Ф4 целиком; `cancelWarning` удаляется; `OwnerCourse` остаётся
- [x] Task: Red (`dmg-test-designer`) — e2e: «Хочу» → одно сообщение «Приглашение»; «Я передумал» закрывает анкету и желание, «Хочу» снова доступно; три вида вопроса и завершение закрепляют желание; продолжение из `pending`; `/start` посреди анкеты → меню, возврат → продолжить ввод. **Критерий:** red падают по существу — 26 красных по существу; после ревью e2e `wish-questionnaire` — 9 тестов (сценарии 1–7) `99e1bec`
- [x] Task: Реализация (Sonnet); удаление старых сторис и старого контракта, тексты пулов — flash по списку брифа. **Критерий:** red зелёные; `LEGACY_EXIT_CODES` пуст; `controllers/questionnaire` и `QUESTIONNAIRE_PATH` удалены; `grep -rnE "handleAction|getCurrent|draftAnswers|toggleDraftAnswer|NEXT_BUTTON_PREFIX" platform/domain/src/questionnaire backend/questionnaire/src` пуст, кроме `draftAnswers` в двух тестах Р-9 (`questionnaire.state.test.ts`, `questionnaire.json-repo.test.ts`) — бриф Ф4, расхождение 1 — всё выполнено; `draftAnswers` — только в двух тестах Р-9; удаление — migrator (Sonnet) вместо flash: сцеплено с правками раннера; `check` 6832/0, граф 593/997 `99e1bec`
- [x] Task: Ревью (Opus); гейт. **Критерий:** замечаний «блокирует» нет — блокеров нет; 1 major (дубль e2e) и 9 minor исправлены одним кругом; `dmg-data-keeper` — миграция не нужна, бэкап до выкатки `99e1bec`
- [x] Task: Conductor - User Manual Verification 'Фаза 4: Переключение входа' (Protocol in workflow.md) — Автопилот, план проверки — в git note контрольной точки

**Приёмка:** критерии 1, 2, 3 (e2e), 5 spec; гейт зелёный.

## Фаза 5: Снятие старого механизма (ФР-5, Р-1, Р-4, Р-8) [checkpoint: e652a78]

- [x] Task: Бриф Ф5 (`dmg-tech-lead`) — список удаляемого: `legacy-ui/`, `bridge/` с мост-контроллерами, `core/` старого UI, `U7BotUiApp`, `BotTransport` в части старого UI (`dialogOf`, `open`, проактив `invite`), `json-bot-session-repo`, сборка моста в `main.ts` и `create-ui-app`, `scripts/ui-code-scanner*` и их тесты; остальное по критерию C-DEBT-58 (`OpenSchoolBot.enter/open/exits`, `U7BotUiAppResolve`, `StandUiApp`, `hold`, DEBT-UI-45 пакета — spec, ФР-5); диспетчер апдейтов — прямо в `dmg-ui`; что сохраняется (`TelegramGuests`, события групп, `/start@бот`, `/persona`, `/log_level`, `ChatQueues`); заглушка старых кнопок (Р-4); хелперы `tests/helpers/*`, `*-bridge.e2e` — «что защищал → где покрыто»; закрываемые долги C-DEBT-58, C-DEBT-41, C-DEBT-45, C-DEBT-70, T-DEBT-17, T-DEBT-19, сужение C-DEBT-60; приёмка — Opus. **Критерий:** бриф принят — [slices/f5-legacy-removal.md](./slices/f5-legacy-removal.md); долг закрывается в Ф5 (гейт `arch:check`), `ui-code-scanner` сужается (D-OS-7), C-DEBT-57 в объёме; DEBT-UI-45 — выпуск `dmg-ui` в Ф7; заглушка — подмена нажатия на `/start` в `OpenSchoolBot.receive`
- [x] Task: Red/пересмотр тестов (`dmg-test-designer`, TST-08) — старая кнопка любого модуля → «Кнопка устарела» и меню; регистрация гостя, события групп, `/start@бот`, `/persona`, `/log_level` — сохранены или перенесены на беседу. **Критерий:** red падают по существу; список согласован с брифом — 66 красных + 4 модуля; e2e `*-bridge` разобраны по правилу отбора `27dc14b`
- [x] Task: Удаление (flash) и диспетчер с заглушкой (Sonnet). **Критерий:** п. 2–4 «Критериев приёмки» брифа Ф5 (расширенный grep по `runners scripts` пуст; каталоги `legacy-ui`, `bridge`, `core`, `controllers` отсутствуют; `ui-code-scanner` сужен, не удалён); гейт зелёный — `check` 6198/0, граф 593/997; `markdown-validator` оставлен (оракул тестов `safeConvert`, хвост Ф7) `27dc14b`
- [x] Task: `dmg-data-keeper` — снимки `data/conversations/` с экраном желания, сессии `data/bot` после снятия (по схеме и фикстурам). **Критерий:** вердикт записан — `error` нет, миграция не нужна, откат безопасен при Р-8 A, бэкап до выкатки; `warn` — экран `pending` без анкеты (Ф4) — счёт на проде перед выкаткой
- [x] Task: `dmg-security-auditor` — маршрутизация апдейтов, заглушка старых кнопок, команда `answer` (чужая анкета, закрытый вопрос, повтор нажатия), уведомления простоя (доступ получателя). **Критерий:** находок `error` нет или закрыты — `error` нет; окно повтора (DEBT-UI-18) — Нурболат C (`q_w5x7pic8mu`), остальные `warn` закрыты `00a6d09`
- [x] Task: Вопрос Нурболату по Р-8 — судьба `data/bot/sessions.json` и `short-ids.json` после снятия (оставить / архив / удалить; расклад: размер, записей; перед любым действием `bun run backup`); herald `ask` без таймаута, `decide` не применять. **Критерий:** ответ получен; действие с `data/` — только по ответу и после бэкапа, иначе файлы не тронуты и это записано в `summary.md` — ответ A (`q_2ok5zp0cj5`): файлы на месте до подтверждения выкатки Ф5, затем `bun run backup:adhoc` и удаление из `data/bot/` с подтверждения Нурболата; в треке `data/` не трогается (`ls -l` на проде: `sessions.json` 54 КБ, `short-ids.json` 73 КБ)
- [x] Task: Ревью (Opus `high`); гейт. **Критерий:** замечаний «блокирует» нет — блокеров нет; 3 major (лишние e2e) и minor исправлены одним кругом; `check` 6165/0, граф 593/997 `00a6d09`
- [x] Task: Conductor - User Manual Verification 'Фаза 5: Снятие старого механизма' (Protocol in workflow.md) — Автопилот, план проверки — в git note контрольной точки

**Приёмка:** критерии 6, 7 spec; строки TST-08 — в `summary.md`.

## Фаза 6: Машинные проверки (ФР-7) [checkpoint: f1bcb78]

- [x] Task: Постановка (`dmg-tech-lead`) — правило в `runProjectChecks` (`scripts/arch-check.ts`): импорт путей `legacy-ui`, `bridge` и старого UI в раннер запрещён; признак и исключения (тесты правила, документация); образец — правила Ф6 меню; прогон по дереву. **Критерий:** признаки и исключения заданы — [slices/f6-machine-checks.md](./slices/f6-machine-checks.md): `LegacyUiImportScanner` по цели импорта (каталог `legacy-ui`, `src/{core,bridge,controllers}`, токен `bridge`, файлы старого механизма), зона — код раскладки долга и `runners/*/tests/`; общий разбор импортов `ImportTargets` с D-OS-7; ID D-OS-14 `8766686`
- [x] Task: Red (`dmg-test-designer`) — пример нарушения ловится, чистое дерево проходит. **Критерий:** red падают по существу — 34 теста, падение на отсутствии модуля; после ревью 26 `8f522f8`
- [x] Task: Реализация (Sonnet). **Критерий:** `arch:check` падает на внесённом импорте и чист на дереве — ручной прогон: код 1, 2 строки D-OS-14; дерево — 0 `8f522f8`
- [x] Task: Ревью (Opus); гейт. **Критерий:** замечаний «блокирует» нет — `error` нет; 4 warn закрыты одним кругом (`index`, зона `runners/*/scripts`, тесты −8), info — цена в D-OS-14; `check` 6191/0 `8f522f8`
- [x] Task: Conductor - User Manual Verification 'Фаза 6: Машинные проверки' (Protocol in workflow.md) — Автопилот, план проверки — в git note контрольной точки

**Приёмка:** критерий 8 spec.

## Фаза 7: Документы и итог (ФР-8) [checkpoint: 311b48502]

- [x] Task: Долг — записи по Р-1 закрыты в Ф5 (бриф Ф5, решение 13); здесь — T-DEBT-15 (аудит e2e раннера: в план или в долг) и выпуск `dmg-ui` 0.21.0 со снятием порта `exits` (DEBT-UI-45, бриф Ф5, решение 11; push — вопрос Нурболату без таймаута). **Критерий:** `docs --check` и `check` зелёные; u7-school на новом теге — `dmg-ui` `v0.21.0` (`69938d8`, push с разрешения Нурболата), T-DEBT-15 → кандидат «Аудит тестов» (`q_5cf7wg0en0` — A), DEBT-UI-18 — триггер «первый дубль» `f8d5f43`
- [x] Task: Документы — `controllers-transition.md` (переход закрыт), `docs/ux.md` (если меняется принцип), `docs/backup.md` (`data/bot/` по Р-8), `release-check.md` (анкета, старые кнопки, апдейты групп, `/cancel` и `/start` посреди анкеты), `tech-stack.md`, README раннера, `decisions.md`; заготовка `questionnaire-redesign.md` снята; п. 16 `queue.md` закрыт. **Критерий:** `docs --check` и `check` зелёные — 6178/0; руководства старого UI сняты, знание — `ui/ui-module.md`; `markdown.ts` — только `safeConvert` `283f10a`; хвосты пакета — `discussion.md` `dmg-ui` (`ca0058d`) `3b940f5`
- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии (число тестов — сигнал; рост без нового поведения объяснён), `bun run graph`, триаж. **Критерий:** регрессов нет — 6178/0 (база 6801: −623 — снят старый механизм и лишние тесты, таблица TST-08), 54 с; граф 593/997 без нарушений `db16dcca4`
- [x] Task: `summary.md` — «было → стало», TST-08 (что защищал → где покрыто), расход моделей, чек-лист ручной проверки, решения без ответа; `summary-tails.md` при хвостах. **Критерий:** критерий 10 spec `db16dcca4`
- [x] Task: Conductor - User Manual Verification 'Фаза 7: Документы и итог' (Protocol in workflow.md) — Автопилот, план проверки — в git note контрольной точки

**Приёмка:** критерии 9, 10 spec; хвосты приёмки разобраны.

---

## Критерий → фаза

| Критерий spec | Фаза |
|---|---|
| 1. «Хочу» → одно сообщение «Приглашение»; «Я передумал» | Ф3 (экран, исход), Ф4 (e2e, переключение входа) |
| 2. Три вида вопроса отвечаются на беседе, одиночный — одним нажатием | Ф1 (форма), Ф3 (экраны), Ф4 (e2e) |
| 3. Ответ на закрытый вопрос не пишется второй раз | Ф2 (тест команды), Ф4 (e2e), Ф5 (аудит) |
| 4. Напоминания 3/6/9 ч со ссылками, без «Прервать» | Ф2 (Job), Ф3 (уведомления) |
| 5. В домене нет `handleAction`, `getCurrent`, `draftAnswers`; старые записи читаются; Лайкерт на новом контракте | Ф2 (чтение, Лайкерт в домене), Ф3 (экраны Лайкерта), Ф4 (вычистка) |
| 6. `grep` по снятым именам пуст, каталоги удалены | Ф4 (`controllers/questionnaire`), Ф5 (остальное) |
| 7. Старая кнопка → «Кнопка устарела» и меню; гость, группы, `/start@бот`, `/persona`, `/log_level` | Ф5 |
| 8. `arch:check` падает на снятом пути | Ф6 |
| 9. Зелёный `bun run check`, число тестов сравнено с базовой линией | Ф1 (линия), Ф7 (финал); гейт каждой фазы |
| 10. `summary.md` | Ф7 |

## Порядок

Ф1 → Ф2 → Ф2а → Ф3 → … → Ф7 последовательно (Ф2а — до брифа Ф3, можно параллельно реализации Ф2: другие репо): UI опирается на контракт домена, переключение входа — на модуль UI, снятие моста — на пустой `LEGACY_EXIT_CODES`. Параллельно можно: red Ф3 с реализацией Ф2 (после принятия брифов), постановку Ф6 — с Ф5, `dmg-data-keeper` и `dmg-security-auditor` Ф5 — между собой.
