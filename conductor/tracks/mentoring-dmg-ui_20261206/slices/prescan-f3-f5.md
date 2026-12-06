# Разведка вопросов Ф3–Ф5 (до брифов)

> `dmg-tech-lead` (Sonnet), 2026-12-06, оркестратор проверил В1 и В2 по коду. Вход для брифов Ф3, Ф4, Ф5: решения ниже — тактика оркестратора; вопросы В1–В3 — к Нурболату, ответы — в разделе «Решения».

## Вопросы к Нурболату

- **В1. Снятие ментором — молча.** `AbandonmentRecipientsDqs` (`abandonment-recipients.dqs.ts:27-30`): студенту сообщают только при `mentor` + `inactivity`. Старая «⛔» снимала как `inactivity` (`monitor.ts:533`) — студент получал «Ты снят с учёбы»; «🔴 забросил» — `by_mentor` (`monitor.ts:650`), молча. Р-7: снятие из хаба всегда `by_mentor` → студент не узнаёт.
- **В2. Итог без подтверждения сразу пишет студенту.** `student.ar.ts:517-526`: `completed` (→ уведомление «🎓 Итог по модулю») — только при первой постановке; смена итога сообщения не шлёт.
- **В3. «Мои потоки» у админа** — список по `mentorId`; админ не ментор потока видит пусто; `canCreate` — только ментор школы (`stream.policy.ts:23-28`).

## Тактика (решено оркестратором)

- Пагинация: `ListPlace` (`frontend/app/src/list-place.ts`) не годится — это «позиция i/N»; страница — состояние экрана, «◀ / ▶», размер — константа (~20), в пакет не выносится.
- Шапка и порядок — по Р-6; маркер 🟡 (а не ↩️ из старого `ui-spec.md`).
- «🏁»: в `data` добавить `studentId`, `links` → карточка студента; событие уже несёт `studentId` (Д-3 — только чтение).
- «➕ Создать поток» → экраны создания модуля `streams`; право — домен (`canCreate`).
- Отказы домена: `NOT_FOUND`, `NOT_COMPLETABLE`, `NOT_STUDYING` — текстом и перечитать экран.
- После итога или снятия — возврат на карточку студента, перечитанную.
- История шагов: `steps[].issuedAt/completedAt` (`student.ar.ts:625-710`), время на шаг — `timeIn` по занятиям (может не быть); названия шагов — из курса (ридер `GetStreamLessonSteps`/`GetStreamStep`); шагов много — пагинация.
- Публичность карточки студента: старая (`monitor.ts` `#handleDetail`) прав не проверяла — общий экран (Р-5) это сохраняет; «🎯 Итог»/«📜 История» — только `canManage`.
- Кнопка меню — `controllers/mentor/stories/submenu.ts:40-53` (`menuButtons`, priority 30, `isSchoolMentor() || isAdmin()`); мост-контроллер `mentor` принимает `menuButtons`: «🛠️ Менторинг» → «Мои потоки». C-DEBT-65 не трогать (`isMentor()` не вызывать).
- Ф4: «4 нажатия от меню» проверяется тестом переходов и снимками, меню — в Ф5.
- Сессии `data/bot` с путём `mentor/*`: мост-контроллер с тем же `name = 'mentor'`, неизвестное — на «Мои потоки»; тест на синтетической сессии.
- **Расхождение с планом:** выход `students` `StreamCardScreenDef` получает `to` на новый список уже в Ф3 (иначе экран недостижим) → правка `bridge.const.ts:180-193` и `legacy-exits.test.ts` — в Ф3; `myStreams` — до Ф4/Ф5.
- Мост: `view-stream-mentor:students|student-detail`, `mentor:monitor:students|detail:<id>|students-all:<streamId>` → список / карточка студента (фильтр «показать выбывших»). Подтверждающие коды итога/снятия из старых сообщений — открывают карточку, не исполняют («чего мост не воспроизводит»).
- Тесты состава в `runners/u7-bot` (границы Ф5): `submenu.test.ts`, `create-ui-app.test.ts`, `config.test.ts`, `legacy-exits.test.ts`, `stream-bridge-controller.test.ts`, `open-school-bot.preview.test.ts`, `open-school-bot-community.test.ts`, `transition-bridge.community.test.ts`, `stream-dmg.test-kit.ts`, `student-dmg.test-kit.ts`, e2e `mentor-management`, `stream-lifecycle`, `streams-create`, `admin`.
- Падение числа тестов в Ф5 (`monitor.test.ts`, `my-streams.test.ts`, `submenu.test.ts`, `mentor-stream-codes.test.ts`, `mentor-management.e2e.test.ts`) — TST-08 построчно.

## Решения

Нурболат, 2026-12-06, в терминале:

- **В1 → сообщать студенту** (Р-15 spec): домен — Д-6, **перенесён в Ф3** (Р12 брифа Ф1): правило `AbandonmentRecipientsDqs` (`mentor` + `by_mentor` → `[{ userId }]`, правка случая в `abandonment-recipients.dqs.test.ts`, `it.each` «сообщать некому»), описание `ListAbandonmentRecipientsUcDef`, текст `StudentRemovedNotificationDef` по причине (`cause` в данные), e2e `streams-inactivity.e2e.test.ts:232` («by_mentor — молча» → студенту текст); текст уведомления — Ф3: «🚫 Ментор снял тебя с учёбы в потоке «…». Если это ошибка — напиши ментору.» + «📋 Поток».
- **В2 → подтверждать первый итог** (Р-16 spec): первая постановка — подтверждение «студент получит сообщение»; смена — без. Ф4; признак «итог уже есть» — из данных записи.
- **В3 → как сейчас** (решил оркестратор, очевидное; Р-18 spec).
- Общий подход — D-OS-10, `docs/ux.md` § 9.
