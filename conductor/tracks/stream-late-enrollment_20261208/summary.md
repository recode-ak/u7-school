# Итог трека `stream-late-enrollment_20261208`

**Назначение:** итог трека «Зачисление в идущий поток и возврат студента» — базовая линия, сделанное по фазам, решения и отклонения. Заполняется по ходу трека.

## Базовая линия (2026-12-08, `0d5b6715b`)

- `CI=true bun run check` — зелёный.
- `bun test` — **6409 pass / 0 fail**, 529 файлов; e2e генератора — 5 pass.
- Подготовка свежей рабочей копии (без неё `check` красный): `bun run graph` — `.dmg/graph.json` в `.gitignore`, без него `docs:links` даёт 4 нарушения; `bun run seed:fixtures` — `data/fixtures/` не в git, без него падают 5 тестов `DataDirAudit`.

## Удалённые тесты

| Тест | Что защищал | Где покрыто / почему не нужен |
|---|---|---|
| `stream.ar.test.ts`: «отказ правки (слово после старта) момент не ставит» (Ф2) | слово в `active` отклоняется и не сбрасывает счёт попыток | поведение отменено (ФР-1б); «active: смена/снятие слова ставит момент», «completed: отказ по слову момент не ставит» |
| `stream.ar.test.ts`, `edit-stream.uc.test.ts`: строки «слово / очистка → `ENROLLMENT_FIELDS_LOCKED`» в `active`, `completed` (Ф2) | слово заперто после старта | поведение отменено; блоки `active` (слово правится) и `completed` (`ENROLLMENT_KEY_CLOSED`) |
| `stream-edit.scode.test.ts`: тесты формы `editEnrollment` (Ф2) | форма «✏️ Набор» | форма заменена; те же сценарии — на `editStart` и `editKey` |
| `stream-edit.scode.test.ts`: «идёт набор: формы … доступны (isEnrolling в данных)» (Ф2, ревью) | обе формы доступны в наборе | дубль «набор, право есть: все формы доступны» |
| `stream-edit.scode.test.ts`: `'editEnrollment' in actions === false` (Ф2, ревью) | отменённое имя формы | тест несуществующего поведения; подписи `editStart`/`editKey` проверяются рядом |
| `student.rules.test.ts`: блок `streamEnrolling` (Ф3) | `active` → `ENROLLMENT_CLOSED` | поведение отменено ФР-1; блок `streamOpen` (`enrollment`/`active` ok, `completed`/`archived` отказ) |
| `enroll-student.uc.test.ts`: «поток не в наборе», «закрытый набор раньше слова», «блокировка: `active` + слово → закрыт» (Ф3) | отказ в `active` | переписаны на `completed`/`archived`, затем (ревью) сведены в тест порядка правил и матрицу `streamOpen` |
| `study-record-marks.test.ts`: «таблица покрывает шесть статусов» (Ф3) | полнота таблицы подписей | переписан на «все статусы» |
| `enroll-student.uc.test.ts`: тесты сценариев идущего потока — выход `requested` (повтор хелпера), третье неверное слово, «в наборе — `enrolled`», живая запись, ментор, нет шагов, допуск, блокировка, выбывший (набор/идущий, без деталей, из другого потока), повторная заявка после отказа, `it.each` по двум статусам потока (Ф3, ревью) | правила зачисления в идущем потоке | тест порядка правил (идущий поток, все отказы по кодам), матрицы правил в `student.rules.test.ts`, «после отклонения — новая запись» в `decline-enrollment-request.uc.test.ts` (TST-08) |
| `stream.module.student.test.ts`: порядок `rules`/`policy`/`emits`/`errors` трёх Def, `safeParse` выхода `getStreamMembers` (Ф3, ревью) | состав Def | зеркала Def (TST-09); порядок — тест порядка UC; `errors`/`emits` — `arch:check`; выход — тесты `memberFacts`/`roster` |
| `fulfill-wish.er.test.ts`: четыре теста `requestApproved` (Ф3, ревью) | закрытие желания при одобрении | тот же путь кода, что `enrolled`; оставлены «из шины» и сценарий сборки «заявка → одобрение → желание `fulfilled`» |
| `student.state.test.ts`: «перечни статусов» (Ф3, ревью) | состав `MEMBER_STATUSES`/`STUDENT_STATUSES` | тавтология; схема — таблица разбора, смысл — тест `isMember` |
| `student.errors.test.ts`: литералы `label`/`description` новых ошибок и `ENROLLMENT_CLOSED` (Ф3, ревью) | тексты | тавтология (TST-09); `kind` — тесты UC и правил; «нет сырого статуса» оставлен |
| approve/decline: `it.each` «не ждущая заявка», «другой поток не мешает», «поток с заявкой не завершить»; `get-stream-step`: заявка/отклонённая → отказ; `own-student.dqs` :74, :86; `stream-members.dqs` «только заявки»; `get-student-by-user` :75; `get-active-student` :75; `group-bases.dqs` :82; `student.rules` :128, :285; `list-enrollment-requests` «заявок нет» с подменой фейка (Ф3, ревью) | дубли | матрица Ar `NOT_PENDING`, правила `notStudyingElsewhere`/`notLeftThisStream`, `stream.rules.test.ts`, `get-stream-lesson-steps`, «самая новая по `enrolledAt`», `memberFacts`/`roster`, `it.each` по статусам, `StreamMembersDqs.requests` «пусто» |

## Фаза 2 — кодовое слово в идущем потоке

Замок по полю: дата старта — только в наборе, слово — в наборе и в идущем потоке; в `completed` — новая `ENROLLMENT_KEY_CLOSED`, текст `ENROLLMENT_FIELDS_LOCKED` — только о дате. `canEditEnrollment` теперь «слово правится» — форма вывода `getStream` не меняется. Экран `streamEdit`: «✏️ Дата старта» и «✏️ Кодовое слово» вместо «✏️ Набор» (решение оркестратора: без дубля поля слова в двух формах). `check` — 6442 pass / 0 fail. Для Ф3: снятие слова в `active` безопасно, пока `enrollStudent` отказывает в идущем потоке; Ф3 меняет это правило — вход без слова станет заявкой (ФР-1).
