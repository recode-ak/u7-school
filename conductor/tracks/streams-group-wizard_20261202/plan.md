# План: `streams-group-wizard_20261202` — мастер создания потока и группа студентов школы

[Spec](./spec.md), заготовка снята, знание — в документах проекта. Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md), правка пакета — [platform-edit.md](../../architecture/platform-edit.md). Черновик плана — `dmg-tech-lead` Sonnet (2026-12-02); роли школы вынесены в Ф1: политика слова и прав мастера в Ф2 опирается на них, а пакет им не нужен.

**Где код.** Ф3 — репо `~/dev/tools/dmg/dmg-ui` и `~/dev/tools/dmg/dmg-core` (только документы); гейт и коммиты — там, SHA пакета — в отметке задачи. Остальные фазы и файлы трека (план, брифы `slices/`, `summary.md`) — u7-school.

**Правила:**
- коммиты — по явным путям (`git commit -- <пути>`), без `git add -A`, `-a`, `.`;
- выпуск версии пакета — сверить `git tag` и `git log` пакета, номер — следующий свободный; **push и тег — вопрос Нурболату без таймаута**;
- `data/` — только фикстуры (`DB_DIR=./data/fixtures`); живые данные — бэкап и подтверждение Нурболата (Ф8, выкатка).

## Модели и усилие

DeepSeek по ходу работы ([deepseek.md](../../architecture/deepseek.md), spec Р-2): исполнение — flash через `scripts/pi-role.ts <роль> <промпт> [--cwd <репо>] --label sgw-F<n>-<шаг>`; red-тесты, черновик брифа, UI с сохраняемым поведением — Sonnet; приёмка брифа, решения, ревью и аудит — Opus. Эскалация: два красных круга flash по одной причине — шаг на Sonnet. После фазы — строка расхода в `summary.md`.

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 Роли школы | Стандарт — смена источника прав (граница доверия), новая зависимость модуля | Sonnet | Sonnet | flash (`migrator`) | Opus + аудит Opus |
| Ф2 Мастер и правка потока | Стандарт — новое доменное поведение (UC правки, «старт в прошлом», query слова), новые экраны на форме | Sonnet `high`; `dmg-ux` flash | Sonnet `high` | домен — flash; экраны — Sonnet (`dmg-ui-author`); удаление старого мастера — flash | Opus `high` + аудит Opus |
| Ф3 Пакет `dmg-ui` | Стандарт — API пакета (темы сообщества, кнопка-ссылка, `decline`) | Sonnet `high` | Sonnet `high` | flash (`dmg-ui-author`); документы — flash; версия — оркестратор | Opus `high` + аудит Opus |
| Ф4 Подъём, основания, лимит, «Что дальше?» | Стандарт — новое доменное поведение; подъём тега — По образцу | Sonnet `high`; `dmg-ux` flash | Sonnet `high` | flash; экран — Sonnet | Opus + аудит Opus |
| Ф5 Заявки, посторонние, «Войти в группу» | Стандарт — манифест сообщества, новые экраны | Sonnet; `dmg-ux` flash | Sonnet | домен — flash; экраны — Sonnet | Opus + аудит Opus |
| Ф6 Тема потока и Job удаления | Стандарт — Job, события, необратимое удаление | Sonnet `high`; `dmg-ux` flash | Sonnet `high` | flash | Opus + аудит Opus |
| Ф7 Пересмотр выпускников | По образцу — Job и экран по образцу Ф5/Ф6 | оркестратор | Sonnet | flash; экран-список с выбором — Sonnet | Opus |
| Ф7а Номер потока | По образцу — счётчик в домене, умолчание мастера | оркестратор | Sonnet | flash; мастер — Sonnet | Opus |
| Ф8 Данные, переход, документы | По образцу; миграция — на фикстурах | оркестратор | Sonnet (скрипт) | `dmg-data-keeper` flash, `migrator` flash, документы flash | Opus; `documentarian` flash |

Риски: Ф4 — самая плотная фаза (при затяжке — под-срезы «основания» / «лимит» / «Что дальше?»); Ф3 — возврат id темы домену (новая форма API, правка решения пакета до реализации); тесты-перечисления (`stream.sensitive.test.ts`, перечни ошибок, событий, UC) — полный `grep` по `*.test.ts` в каждом брифе.

---

## Фаза 1: Роли школы [checkpoint: 3950570]

- [x] Task: Базовая линия — u7-school: `bun run check`, `CI=true bun test`, `bun run graph` (узлы, рёбра); `dmg-ui`: `bun run check`, `bun run smoke`, версия и `git describe`; числа — в `summary.md` `176e60b`
- [x] Task: Бриф Ф1 (`dmg-tech-lead` Sonnet; приёмка Opus) — `slices/f1.md` `e94a434`
    - [x] свойства школы в сборке (Р-14): менторы и организаторы по uuid в коде, срок жизни темы, срок пересмотра; `SCHOOL_MENTOR_IDS` и тестовая подстановка уходят
    - [x] выжимка «роль в школе» в субъекте; политики `stream` — по ней, роль MENTOR пользователя для прав не читается (Р-8)
    - [x] зависимость модуля «организаторы школы» для системных query; один query получателей (Р-9)
    - [x] тесты-перечисления и e2e, опирающиеся на роль MENTOR — список
- [x] Task: Red (`dmg-test-designer` Sonnet): ментор из списка создаёт и ведёт поток, пользователь с ролью MENTOR вне списка — нет; ADMIN — да; организаторы приходят системному query; человек с двумя ролями — одно сообщение `587d962`
- [x] Task: Реализация (`migrator` flash); `check`, `arch:check`, `dmg:check`, `graph` `587d962`
- [x] Task: Ревью (`dmg-reviewer` Opus) и аудит (`dmg-security-auditor` Opus): источник прав, резолвер `79fd106`
- [x] Task: Conductor - User Manual Verification 'Фаза 1: Роли школы' (Protocol in workflow.md) `3950570`

**Приёмка Ф1:** `git grep SCHOOL_MENTOR_IDS` пуст; политики `stream` не читают роль MENTOR пользователя; тест одного сообщения при двух ролях зелёный; `check` зелёный, граф — против базовой линии.

---

## Фаза 2: Мастер и правка потока [checkpoint: d7a1d67]

- [x] Task: Бриф Ф2 (`dmg-tech-lead` Sonnet `high`, `dmg-ux` flash — тексты мастера, подпись «поля из модуля», подсказка слова, «Ничего не изменилось», «старт в прошлом»); приёмка Opus — `slices/f2.md` `7be88d9`
    - [x] зона школы в домене для «начала дня» и проверки «старт в прошлом» (Р-4)
    - [x] query «слово потока» с политикой управления (Р-5); `getStream` слово не отдаёт
    - [x] UC «изменить поток» (Р-19): поля, `expectedVersion`, ограничения по статусу — Нурболат: все поля, защита по статусу инвариантом, две кнопки «Описание» / «Набор» (бриф П-5)
    - [x] вход мастера из старого `mentor` (выход моста), выход карточки «К моим потокам» (Р-18)
    - [x] `createStream` без `telegramGroupId`/`telegramGroupInvite` на входе (поля в состоянии — до Ф8)
- [x] Task: Red (`dmg-test-designer` Sonnet `high`): `START_IN_PAST` на поле `startDate`; UC правки — права, инвариант «статус × поле», «Ничего не изменилось», конфликт версии; query слова — ментор потока, организатор, ADMIN видят, студент и гость — нет; маска слова в логе и oplog; мастер модуль → форма → карточка; нет модулей — действие отключено с причиной; кнопки «✏️ Описание» / «✏️ Набор» только у управляющего `aef025d`
- [x] Task: Реализация — домен и прикладной слой (flash), экраны `platform/ui/src/streams`, `frontend/streams` (Sonnet `dmg-ui-author`); примеры и снимки (ФР-11) `aef025d`
- [x] Task: Удаление старого мастера (`migrator` flash): `create-stream.ts` и тесты, коды моста `mentor`; удалённые проверки — строками TST-08 в `summary.md` `aef025d`
- [x] Task: Ревью (`dmg-reviewer` Opus `high`) и аудит (`dmg-security-auditor` Opus): слово — запись, карточка, лог, oplog, снимок беседы `aef025d`
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Мастер и правка потока' (Protocol in workflow.md)

**Приёмка Ф2 (spec 1, 2, 2а, часть 10):** `git grep CreateStreamStory -- . ':!conductor'` пуст; тесты отказа на поле, «Ничего не изменилось», конфликта версии, видимости слова зелёные; поля модуля переносятся в поток; `check`, `graph` зелёные.

---

## Фаза 3: Пакет `dmg-ui` (другой репо) [checkpoint: fb43bc77c]

- [x] Task: Бриф Ф3 (`dmg-tech-lead` Sonnet `high`; приёмка Opus) — `slices/f3.md` `591679c` — Нурболат: В-1 B (домен зовёт порт тем), В-2 A (ссылка в представлении), В-3 B (уведомление в место); В-4 (место вызова) — к Ф6
    - [x] место сообщества (нейтрально к мессенджеру): создать тему, переименовать, удалить, написать в тему; возврат id темы домену (реакция с результатом → UC домена или иное) — при правке решения пакета — до реализации
    - [x] кнопка-ссылка наружу (DEBT-UI-46): chat, Telegram (URL-кнопка), web
    - [x] `decline` заявки (DEBT-UI-28); DEBT-UI-25 (`inviteLink`) — удалить мёртвую операцию или оставить с причиной
    - [x] документы Р-6 в `dmg-core` и `dmg-ui`: различие `F.sensitive` / `F.secret`, последствия, предупреждение автору
- [x] Task: Red (`dmg-test-designer` Sonnet `high`) в `dmg-ui`: четыре операции тем на `MemoryMessenger`, кнопка-ссылка в трёх каналах, `decline`
    - [x] часть 1 «сообщество» — 151 red в 14 файлах; удалён тест `inviteLink` (communities.test.ts)
    - [x] часть 3 «уведомление в место» — 60 red + 2 файла `CommunityNotices`; тесты не удалялись
    - [x] часть 2 «кнопка-ссылка» — 101 red в 17 файлах; тесты не удалялись
- [x] Task: Реализация (`dmg-ui-author` flash, `--cwd dmg-ui`): код, учебный набор `packages/example`, документы пакета; `check`, `smoke`
    - [x] часть 1 «сообщество» — `dmg-ui` `c4e9d3f`: `CommunityTopics`, `decline`, `BotApi` +4, `inviteLink` снят; check 7282 pass / 341 файл
    - [x] часть 3 «уведомление в место» — `dmg-ui` `965d7a2`: D-UI-143, UI-41/CH-04/PG-08, `placesOf`, `PlaceDelivery`, `CommunityNotices`; check 7370 pass / 350 файлов
    - [x] часть 2 «кнопка-ссылка» — `dmg-ui` `ce882f1`: `MessageLink`, `kit.link`, `ExternalUrl`, URL-кнопка, ссылки в снимке, браузерный сценарий; check 7567 pass / 358 файлов, browser 74 pass; `smoke` — на шаге «Версии»
- [x] Task: Документы Р-6 в `dmg-core` (flash, `--cwd dmg-core`); `docs:impact` по путям в обоих репо; сверка Opus — `dmg-core` `bea9530` (D-117, таблица меток `oplog.md` §2); в `dmg-ui` `docs:impact` нет — лист формы, роль и скил — в реализации (бриф П-7)
- [x] Task: Ревью (`dmg-reviewer` Opus `high`) и аудит (`dmg-security-auditor` Opus): права Bot API, удаление темы — ревью: 2 error → правки; аудит: 2 medium (handle темы → `<chat_id>:<thread_id>`, решение оркестратора; UI-41 запрещает `sensitive`); повторное ревью: 2 error → второй круг; `dmg-ui` `8623491`, `faf24b5`, check 7660 pass / 359, browser 74; отчёты — конец `slices/f3.md`
- [x] Task: Версии (оркестратор): `dmg-ui` — минор, `dmg-core` — патч документов; `check`, `smoke`/`e2e`; теги локально; **push обоих — вопрос Нурболату без таймаута**
    - `dmg-core` `0087f40` (v0.11.1), `dmg-ui` `fd91bac` (v0.13.0, D-UI-144); smoke `git+file` и `git+ssh` — ok; push `main` и тегов — Нурболат, `q_o0kbtpemq7` A
- [x] Task: Conductor - User Manual Verification 'Фаза 3: Пакет dmg-ui' (Protocol in workflow.md)

**Приёмка Ф3 (spec 3, часть 11):** гейты пакетов зелёные; DEBT-UI-28, DEBT-UI-46 закрыты, DEBT-UI-25 — закрыт или переписан; различие меток описано в обоих репо; теги опубликованы после ответа Нурболата.

---

## Фаза 4: Подъём тега, основания, лимит попыток, «Что дальше?» [checkpoint: 0b5a1b458]

- [x] Task: Подъём тегов (`migrator` flash): `dmg-core`, затем `dmg-ui` во всех `package.json`; `bun install`, `bun run dmg:sync`, `bun run agents:sync`; поломки по «Что сломано»; `check`; коммит с тегами и SHA
- [x] Task: Бриф Ф4 (`dmg-tech-lead` Sonnet `high`, `dmg-ux` flash — экран «Что дальше?», отказ лимита); приёмка Opus — `slices/f4.md` (+ `slices/f4-ux.md`), П-1…П-12; `q_6armcr0q2z` — A/A по таймауту, п. 2 подтверждён поздним ответом (+ DISC-OS-14)
    - [x] основания членства как DQS (Р-10), замена `GroupExclusionsDqs`; пересчёт по событиям — `GroupBasesDqs`, факты `schoolRoles` и `removedTopicStreamIds` (П-5), реакция на `nextPreferenceChosen`
    - [x] хранение лимита попыток (Р-7): агрегат попыток «человек + поток», неверное слово — исход `ok`, блокировка — `TOO_MANY_ATTEMPTS` (П-1…П-3); адрес экрана без счётчика
    - [x] UC (self) `setNextPreference` и сторис «Что дальше?» `chooseNext` (Р-20, П-4…П-6)
- [x] Task: Ф4.1 «Основания» — red (`dmg-test-designer` Sonnet `high`) → домен и прикладной (`dmg-api-author` flash, $0.04, круг один); `check` 4656 pass `f66f061`
- [x] Task: Ф4.2 «Что дальше?» — red (`dmg-test-designer` Sonnet `high`) → домен и прикладной (`dmg-api-author` flash, $0.06, круг один) → сторис `chooseNext`, экран `streamNext`, действие карточки (`dmg-ui-author` Sonnet); оркестратор: исход из ответа домена (D-72), правка red-теста `label` действия по `q_e3eucvp7pk` (A); `check` 4773 pass, граф 368/580 `1f1d66c40`
- [x] Task: Ф4.3 «Лимит попыток» — red (`dmg-test-designer` Sonnet `high`) → агрегат, `enrollStudent`, query (`dmg-api-author` flash, $0.22, два круга) → экран записи без счётчика, потребители адреса, документы D-OS-9 и `controller-to-dmg-ui.md` (`dmg-ui-author` Sonnet); оркестратор: id пары — `EnrollmentAttemptId` в прикладном слое (ARC-02 не пускает хеш в домен), причина отключения без времени — время выводит вид (П-7), UC попыток — в папке агрегата (MAN-10), e2e под причину; `check` 4897 pass, граф 370/583 `121434b98`
- [x] Task: Ревью (`dmg-reviewer` Opus) и аудит (`dmg-security-auditor` Opus): лимит, основания, исключение — блокеров нет; правки круг один (`record` в Ar, тексты из констант, чистка TST-08), DISC-OS-15/16; решения — `slices/f4.md` «Ревью и аудит фазы»; `check` 4831 `484bb01fe`
- [x] Task: Conductor - User Manual Verification 'Фаза 4: Подъём, основания, лимит' (Protocol in workflow.md) `0b5a1b458`

**Приёмка Ф4 (spec 4, 6, 11):** u7-school на новых тегах; тесты лимита, оснований и «Что дальше?» зелёные; `git grep ENROLL_ATTEMPTS_LIMIT` в экране пуст; `check`, `graph` зелёные.

---

## Фаза 5: Заявки, посторонние, «Войти в группу» [checkpoint: ef9bc5ddd]

- [x] Task: Бриф Ф5 (`dmg-tech-lead` Sonnet, `dmg-ux` flash — $0.11); приёмка Opus — `slices/f5.md` (+ `slices/f5-ux.md`), П-1…П-10; `q_aut709dck4` — B (Нурболат): принятие организатором — основание без срока
    - [x] сигнал `requested` в манифесте группы студентов: одобрение по основанию, иначе — организаторам (В4, В11)
    - [x] место события постороннего — агрегат участника группы студентов `group-participant` в модуле `stream`, запись на человека (П-1, уточнение П-9 Ф4); новой связи модулей нет
    - [x] экраны «Принять / Отклонить» (отказ с подтверждением) и «Участники без основания» с «🚪 Исключить» (В10, П-6, П-7)
    - [x] кнопка-ссылка «👥 Войти в группу» на «Вы записаны», карточке и «Что дальше?» после «дальше/повторить»; ссылка — `getGroupInvite` при основании (П-4)
- [x] Task: Ф5.1 «Заявки и посторонний в домене» — red (`dmg-test-designer` Sonnet `high`, ≈130 тестов) → домен и прикладной (`dmg-api-author` flash, $0.29, круг один); оркестратор: уведомление постороннего переведено на событие участника уже в Ф5.1 (иначе сборка), `admittedByOrganizer` — обязательный факт (`GroupPersonFacts` у DCS/DQS); `check` 4996 pass, граф 390/607 `9cd449528`
- [x] Task: Ф5.2 «Манифест, уведомления, экраны организатора» — red (`dmg-test-designer` Sonnet `high`, ≈100 тестов) → `dmg-ui-author` Sonnet (круг один); оркестратор: `requestedAt` у заявки, «вошёл, вышел, вошёл» — два сообщения (`RepeatSignals` по участнику), без `mainMenu`, раскладка по NM-01; `check` 5121 pass, граф 403/637
- [x] Task: Ф5.3 «Кнопка-ссылка» — red (`dmg-test-designer` Sonnet `high`, ≈34 теста) → `getGroupInvite` (flash, $0.05) → экраны (`dmg-ui-author` Sonnet), круги по одному; «Вы записаны» на «ты» (label `✅ Запись прошла`); `check` 5163 pass, граф 404/641
- [x] Task: Ревью (`dmg-reviewer` Opus) и аудит (`dmg-security-auditor` Opus): заявка, исключение — блокер аудита (high): `RepeatSignals` глушил повторный вход исключённого → `joined` не отсеивается; TST-08 (6 major), id участника по школе; правки — flash $0.18, круг один; решения — `slices/f5.md` «Ревью и аудит фазы»; CHANGELOG (П-10); `check` 5149 pass `b30763b5c`
- [x] Task: Conductor - User Manual Verification 'Фаза 5: Заявки и вход в группу' (Protocol in workflow.md) `ef9bc5ddd`

**Приёмка Ф5 (spec 5):** тесты заявок, постороннего и кнопки зелёные; C-DEBT-63 закрыт; `check`, `graph` зелёные.

---

## Фаза 6: Тема потока и Job удаления [checkpoint: 34be2340e]

- [x] Task: Бриф Ф6 (`dmg-tech-lead` Sonnet `high`, `dmg-ux` flash — $0.05); приёмка Opus — `slices/f6.md` (+ `slices/f6-ux.md`), П-1…П-8; под-срезы Ф6.1 «состояние, основания, сборщик» → Ф6.2 «порт, ER, Job» → Ф6.3 «уведомления, исключение, бот»; дата удаления — день считает домен (П-2); стратегических вопросов нет; DISC-OS-18
    - [x] вводные из Ф3 (`slices/f3.md`, П-10, «Д. 1»): порт тем `StreamTopicsPort` в `StreamDeps`, адаптер поверх `CommunityTopics` `dmg-ui` с поздней привязкой (U7App раньше мессенджера); место вызова — **ER по событию + Job удаления** (Нурболат, `q_p7kr6gqkyw`, D-41); сообщение в тему — уведомление в место (`recipients.from: 'place'`, `CommunityNotices`); права бота — `can_delete_messages`; по аудиту Ф3: handle темы пишет в домен только `system` (команда записи — `callers: ['system']`), смена группы в окружении обнуляет привязки тем; данные уведомления в место — только видимое каждому участнику (UI-41 запрещает `sensitive`); ссылка «Войти в группу» — только из окружения
    - [x] состояние: поле темы (id, «создана ботом»), `completedAt`; событие `stream.completed`
    - [x] реакции: создание потока → тема; завершение → сообщение, метка `🏁`, предупреждения со ссылкой на «Что дальше?» (бриф Ф4 П-8: ссылка — в личном уведомлении `StreamNextScreenDef.at({ streamId })`, в теме — текст без ссылки, UI-41)
    - [x] основания: подставить `removedTopicStreamIds` в `listGroupExclusions` из потоков записей (бриф Ф4 П-5); второй query исключения по потоку для удаления темы
    - [x] Job удаления по сроку: выборка «завершён, тема жива, срок вышел», идемпотентность, только свои темы, исключение потерявших основание
- [x] Task: Red (`dmg-test-designer` Sonnet `high`, по под-срезам Ф6.1–Ф6.3): поток без темы — норма; Job удаляет только тему бота; после удаления исключены выпускники без выбора «дальше/повторить»; повторный прогон пуст; сбой одной записи не обрывает обход
- [x] Task: Реализация (flash)
    - [x] Ф6.1 «состояние, основания, сборщик»: red Sonnet (56 red, перечисления: 46 UC; удалён тест «getStream: system не допущен» — П-2), реализация flash `sgw-F61-api` $0.29; дефектный round-trip репо переписан оркестратором (`StreamAr.restore` + `save` → `VersionConflict`, D-36); MAN-06 «`topicRemoved` никто не публикует» — до Job Ф6.2
    - [x] Ф6.2 «порт, ER, Job»: red Sonnet, реализация flash `sgw-F62-api` $0.13; тип журнала фейка порта сужен оркестратором (flash расширял `op` до `string` ради теста); D-41 — второй случай; граф 410/649; сомнение flash — ER читает название и старт через `view()` (к ревью)
    - [x] Ф6.3 «уведомления, исключение, бот»: red Sonnet (8 новых файлов, «ровно пять» → шесть реакций), query мест и получателей — flash `sgw-F63-api` $0.04, уведомления `streamTopicFinished`/`streamCompleted`, реакция `topicRemovalExclusion`, адаптер `GroupStreamTopics`, сборка бота — `dmg-ui-author` Sonnet; повторная привязка слота в тестовом мире — пересылающий порт `ForwardedStreamTopics` в хелпере (бот видит только `bind`); оркестратор: вариант «темы нет × не пройден» — «Чтобы остаться и после пересмотра…» (ux 4.4 по смыслу), e2e искал новую строку по handle, совпадавшему с фикстурой, — по названию; тема снята между query и чтением — код темы `err(NOT_FOUND)`, сообщение не уходит; check 5322 pass, граф 415/663
- [x] Task: Ревью (`dmg-reviewer` Opus) и аудит (`dmg-security-auditor` Opus): удаление только своих тем — ревью: блокеров нет, 7 major (D-87, TST-08), правки Sonnet в один круг (−38 тестов); аудит: злоупотреблений нет, тест «система: признаки false», `call-uc.ts` → DISC-OS-19; `CommunityTopics.owns` → `discussion.md` `dmg-ui` (`e551a18`); check 5284, граф 415/663
- [x] Task: Conductor - User Manual Verification 'Фаза 6: Тема потока' (Protocol in workflow.md) `34be2340e` — Автопилот: ручная проверка считается пройденной; e2e `streams-topic` закрывает критерий 2

**Приёмка Ф6 (spec 7):** тесты темы и Job зелёные; новый код не читает `telegramGroupId`/`telegramGroupInvite`; `check`, `graph` зелёные.

---

## Фаза 7: Пересмотр выпускников [checkpoint: 539d42240]

- [x] Task: Бриф Ф7 (`dmg-tech-lead` Sonnet `high`, `dmg-ux` flash — $0.09); приёмка Opus — `slices/f7.md` (+ `slices/f7-ux.md`), П-1…П-10; под-срезы Ф7.1 «решение организатора, срок, три UC» → Ф7.2 «круг пересмотра и Job» → Ф7.3 «уведомление, экран, исключение, e2e»; DISC-OS-14 — отдельный трек (Нурболат, `q_0fugfde053`), тем же ответом — Ф7а «Номер потока» (Р-21)
    - [x] Job ежедневно, «раз за срок» — агрегат-часы на школу и метка вопроса; одно уведомление организаторам, пустое не уходит
    - [x] «Убрать» / «Оставить» — отметка на записях студента, `GroupBasesDqs` — `holdsAlumniBasis()`; в списке все, у кого основание только от выпуска
    - [x] экран — выбор состоянием и `toggle` (образец пакета «Выполнить выбранные»), без действий строки (UI-38)
- [x] Task: Red (`dmg-test-designer` Sonnet): уведомление раз за срок; «Убрать» снимает основание и исключает; «Оставить» продлевает до следующего срока
- [x] Task: Реализация (flash; экран — Sonnet) — red по под-срезам (у каждого свой, копия в scratchpad, сверка `cmp` после автора)
    - [x] Ф7.1 «решение организатора, срок, три UC»: red Sonnet `high` (70 red, 14 файлов, удалений нет), реализация flash `sgw-F71-api` $0.16, круг один; оркестратор: у `listAlumniReview`/`dismissAlumni`/`keepAlumni` снят `visible: true` (UI-11 без экрана) — вернуть с экраном Ф7.3 вместе с проверкой в `stream.module.student.test.ts`; `docs:check` — ID `dmg-ui` в строке Ф6 плана заменён ссылкой; check 5418 pass, граф 419/667
    - [x] Ф7.2 «круг пересмотра и Job»: red Sonnet `high` (5 новых файлов, 3 перечисления, удалений нет; проверка проходимости — временная реализация в копии репо), реализация flash `sgw-F72-api` $0.11, круг один; ключ сборки `groupReviews` (`reviews` занят peer-review); новый файл `streams/group-reviews.json` — к `dmg-data-keeper` Ф8; check 5453 pass, граф 422/669
    - [x] Ф7.3 «уведомление, экран, исключение, e2e»: red Sonnet `high` (6 новых файлов + фикстура мира экрана, 4 перечисления, удалений нет; e2e 6 сценариев В14/П-6), реализация `dmg-ui-author` Sonnet — реакция `alumniRemovalExclusion` (одна запись манифеста, flash не запускался), уведомление `alumniReviewDue`, сторис `reviewAlumni`, экран `alumniReview` (действующий выбор — пересечение с данными, П-6), `visible: true` у трёх UC возвращён, +8 снимков; круг один, red не тронут (`cmp`); check 5513 pass, граф 429/681
- [x] Task: Ревью (`dmg-reviewer` Opus) и аудит (`dmg-security-auditor` Opus): блокеров нет; общая находка — срок старых записей плыл (закреплять `completedAt` при первой записи, без миграции); отметки в тексте списка, повторы id, выборка после права, `count` = список экрана, D-45 (→ `discussion.md` `dmg-core`, `ff5e65a`), TST-08 (−48 тестов); правки Sonnet в один круг; итоги — `slices/f7.md` «Ревью и аудит»; П-10 — `discussion.md` `dmg-core` (`ff5e65a`) и `dmg-ui` (`b2573fe`); check 5465, граф 429/681
- [x] Task: Conductor - User Manual Verification 'Фаза 7: Пересмотр выпускников' (Protocol in workflow.md) `539d42240` — Автопилот: ручная проверка считается пройденной; e2e `streams-alumni-review` закрывает критерии 8, 9

**Приёмка Ф7 (spec 8, 9):** тесты пересмотра зелёные; человек с двумя ролями получает одно уведомление; `check` зелёный.

---

## Фаза 7а: Номер потока (Р-21) [checkpoint: 165bc82]

- [x] Task: Бриф Ф7а (оркестратор, по образцу; `dmg-tech-lead` Sonnet; приёмка Opus) — `slices/f7a.md`: где живёт нумератор (модуль `stream`, школа — из сборки, модуля `school` в домене нет), выдача номера в UC создания (атомарно с потоком, без дыр при отказе — или с дырами, решение брифа), умолчание названия в мастере (`stream-create.scode.ts`), начальное значение 9 — свойство школы (`q_lhwjl3vep8`) `39705dd`
- [x] Task: Red (`dmg-test-designer` Sonnet): номера идут подряд; номер расходуется при названии без номера; умолчание «{модуль} {номер}» в мастере; ментор меняет название
- [x] Task: Реализация (flash; мастер — Sonnet `dmg-ui-author`) — red Sonnet `high` (+39 кейсов, 4 новых файла, удалений нет, один тест умолчания переписан), домен/backend/сборка flash `sgw-F7a-api` $0.13 (круг один), экран и код мастера Sonnet; red не тронут (`cmp`); check 5507 pass, граф 431/683
- [x] Task: Ревью (`dmg-reviewer` Opus): блокеров нет; DOM-02 — `issue` вернул `Result` (снят п. 1 приёмки брифа), TST-08 — −13 тестов, `StreamNumeratorCollector` → `StreamNumeratorSource`, тексты; правки Sonnet в один круг; итоги — `slices/f7a.md` «Ревью»; check 5497 pass, граф 431/683
- [x] Task: Conductor - User Manual Verification 'Фаза 7а: Номер потока' (Protocol in workflow.md) `165bc82` — Автопилот: ручная проверка считается пройденной; e2e В10 `streams-create` закрывает критерий 12

**Приёмка Ф7а (spec 12):** тесты нумератора и умолчания мастера зелёные; `check`, `graph` зелёные.

---

## Фаза 8: Данные, переход, документы [checkpoint: 1d2ac35]

- [x] Task: Совместимость и миграция (`dmg-data-keeper` flash) `04014a5` — **только фикстуры** (+ бриф Ф7 П-7: первый пересмотр после выкатки — засеять ли круг, вопрос без таймаута; у старых записей срок от `updatedAt`; + бриф Ф1 В-3: `SCHOOL_MENTOR_IDS` в окружении прода и пользователи с ролью MENTOR вне списка школы — в расклад перехода; + бриф Ф4 П-10: адреса `streamEnroll` с `attempts` в `data/links/` и `data/conversations/`, новый файл `streams/enrollment-attempts.json`): удаление `telegramGroupId`/`telegramGroupInvite`, новые поля потока, снимки бесед со старым мастером и словом в черновике, сессии бота
- [x] Task: Скрипт миграции (`migrator` flash, по образцу `scripts/update-stream-snapshot.ts`: `--dry-run`, предпросмотр, подтверждение); поля уходят из `StreamState`, тестов, миров и e2e — red Sonnet (27 тестов скрипта + 1 репо), реализация flash `sgw-F8-migrate` $0.09, круг один; оркестратор: ARC-04 в red (`GroupReviewState` из входа `testing`), ID брифа из кода; скрипт разовый — C-DEBT-66 (критерий grep Ф8 — с исключением Места долга); фикстуры: `--dry-run` не пишет, прогон на копии + повтор — 0 изменений, `data:audit` 0 ошибок; check 5523 pass, граф 431/683
- [x] Task: Инструкция перехода в `docs/` (flash, сверка Opus): ссылка с заявкой вместо открытой, отзыв старой, id служебных тем, проверка прав бота чтением, сверка списка менторов с Нурболатом; порядок — стоп бота, `bun run backup`, миграция, запуск; каждое действие с прода — с подтверждения — `docs/streams-group-transition.md`, flash `sgw-F8-transition`; оркестратор: checkout тега до миграции (скрипт есть только в новом коде; `deploy.sh` не годится — запускает бота сразу), смысл засева по коду Job, запуск по конфигу pm2; **дефект скрипта**: голый id `streamEnroll` вместо полного `openSchoolUi/streams/streamEnroll` — на проде адреса не мигрировались бы (исправлено, `slices/f8.md` §5); лист снимается с C-DEBT-66
- [x] Task: Документы u7-school (flash, сверка Opus): `platform/domain/docs/school.md` — текущее состояние, основания (решение организатора, «Что дальше?»), вход (организаторы), свойства и номер потока, роли как есть; `platform/ui/docs/school.md` — роли в коде; `docs/ux.md` §8 — поле `F.sensitive`; `docs/backup.md` — слово мастера в снимках бесед и бэкапах; `controller-to-dmg-ui.md` — образец мастера и правки (`newStream`, «✏️ Описание», «✏️ Набор»); C-DEBT-59 — `streamNumberBase`; заготовка снята, тестовые группы — в `schools-system.md`, ссылки переведены на spec трека; `docs:check`, `arch:check` — 0 (`migrator` flash $0.08, 57 ходов)
- [x] Task: Ссылки на бриф в коде трека (CODE-04) — `migrator` flash $0.10, 82 хода: ~390 мест в 229 файлах, ссылки убраны или переписаны своими словами; C-DEBT-62 — Место пересчитано (31/28, чужие треки): трек добавил ~370 строк с ID брифа (`Р-N`, `П-N`, `ФN`, `ВN`) в комментарии и имена тестов ~225 файлов — заменить своими словами или убрать; признак C-DEBT-62 расширить на `ФN`/`ВN`, Место сузить
- [x] Task: Приёмка документов — `documentarian` flash и свежий читатель; ревью (`dmg-reviewer` Opus) — плюс `dmg-security-auditor` Opus (скрипт пишет в `data/`); блокеров нет; правки скрипта (атомарная запись, план до записи, отказ без `streams.json`, битый файл без текста, `screen` старого мастера, TST-08) — flash, правки инструкции и листов — оркестратор; `check` 5529/0
- [x] Task: Conductor - User Manual Verification 'Фаза 8: Данные, переход, документы' (Protocol in workflow.md) — Автопилот, отчёт в git note 1d2ac35

**Приёмка Ф8 (spec 10):** `git grep 'telegramGroupId\|telegramGroupInvite' -- . ':!conductor' ':!data'` пуст вне Места C-DEBT-66; миграция на фикстурах идемпотентна, `--dry-run` ничего не пишет; инструкция перехода есть; `check`, `graph` зелёные.

---

## Завершение трека

- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии, триаж красных, строки TST-08 удалённых тестов — в `summary.md`
- [x] Task: Итог — `summary.md` (решения без ответа — Автопилот п. 8), хвосты приёмки — `summary-tails.md`; `tracks.md` — `[x]`, очередь — п. 12а вычеркнут; архивация по [workflow.md](../../workflow.md)
