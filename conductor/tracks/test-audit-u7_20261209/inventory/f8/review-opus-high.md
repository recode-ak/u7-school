# Ревью Ф8 · `runners/u7-bot` — `dmg-reviewer` Opus high

Постановка — `inventory/f8/prompt-review.md`; копия дерева на `468728519`. ≈289k токенов, 20 мин, 25 мутаций. Отчёт перенесён оркестратором из последнего сообщения ревьюера (сокращены только повторы).

**Статус: готово.** Блокеров и major нет. Ни один путь человека и ни один эффект сборки не потерял сквозной сценарий; все 29 личных уведомлений через `delivery` доставляет хотя бы один тест бота; 14 мутаций выборки упали ровно там, где сказано в «где покрыто». 5 minor и одна находка вне границ.

| ID | файл:строка | суть | severity | причина |
|---|---|---|---|---|
| §7.11 / Б-20 | `runners/u7-bot/tests/e2e/school.e2e.test.ts:34-42` | оставленный сквозной держит 8 литералов карточки отзыва (`🎯 Повод: завершение потока`, `✍️ От: `, `👤 Кому: `, `(ментор)`, `(студент, ` …) — все есть в `open-school-bot.preview.test.ts.snap`; путь и `name` школы держат `U7 School` и счётчики `1/N → 2/N`; бриф разрешал снять («можно») | minor | |
| §7.11 / Б-6 | `streams-enroll.e2e.test.ts:322` и `peer-review-write.e2e.test.ts:140` | два «Н» держат один механизм пакета «`/start` посреди ввода — следующий текст не уходит в UC»; A1 и A2 шли параллельно и пары не видели; хватит одного, свойство — `dmg-ui` (теста там нет) | minor | |
| §7.1 | `summary.md` Ф8 A1: «ушёл %s: тишина…», «чужой ментор…» | ссылки частично верны: D3 не роняет первый названный `accept-group-leave.uc.test.ts` «живая запись в потоке другой школы», падает `school-student.dqs.test.ts` «live…/liveIn…» (в скобках); `stream-card.scode.test.ts` «ментор набора: запуск…» не ловит MA1, ловят тест флагов (MA6) и соседние тесты карточки; вывод верен, ссылку уточнить | minor | |
| §7.1, §7.15 | `summary.md` «### Ф8 · …»; `plan.md` | сомнения шагов (A1 — 4, A2 — 7, B — 6) — только в отчётах шагов, решения нет | minor | |
| вне границ | `platform/ui/src/streams/student-group/student-group-setup.notification.ts` | уведомление `studentGroupSetup` (Job → организаторам) не доставляет ни один тест бота ни на базе, ни на HEAD — дыра до фазы, кандидат в T-DEBT-27 | вне границ | |

## Пути поимённо

Удалены файлы `learning-program.e2e`, `student-dmg.e2e`; в `community-groups.e2e` остался 1 из 3.

| Путь | e2e на базе | e2e на HEAD | Вердикт |
|---|---|---|---|
| Гость → вход | entry (22) | entry: «регистрирует гостя…», «текст без живого экрана…» | цел; 10 удалений Б-9 верны: бот собирает пакетные `Conversations`, `TelegramUpdates`, `UiNotifier`, переопределены только тексты `closed`, `unknownRef` — их держат оставленные «Н» (O, T) |
| Гость → школа и каталоги | school 4, streams-catalog 8, courses 6 | school «сквозной…», streams-catalog «сквозной…», courses «📖 Курсы…» | цел |
| Гость → программа потока | learning-program 1, streams-catalog «гость: …» | — | e2e нет, теряется только ветка экрана: те же `GetStream`/`GetStudentInStream`, что у карточки (её проходит streams-catalog «сквозной»); аудиторию держит `stream-program.scode` — принято |
| Студент: запись | streams-enroll 22 | «1.», «6.», «3.», «3б.», «7.», «8.», «9.» | цел |
| Студент: хаб учёбы | study-hub 12 | «живая запись (Андрей)…» | цел; список, порядок, исходы, «поток завершён» — scode (MB1) |
| Студент: шаг и занятие | learning-step 6, study-session 8 | 2 + 3 | цел |
| Студент: итог и «что дальше» | study-outcome 11, streams-next 6 | 5 + 2 | цел |
| Студент: отзывы | peer-review-write 10, peer-review-notifications 17 | 3 + 3 | цел |
| Студент: анкета и желание | wish-questionnaire 19, wish-notifications 5 | 7 + 2 | цел |
| Студент: уход и роли | student-dmg 2 | streams-enroll «17.» | путь ухода цел; инвариант ролей — граф (`who-calls addRoleToUser`/`removeRoleFromUser` — вызывающих нет; новое ребро краснит `docs:gen --check`) |
| Ментор: создание и запуск | streams-create 10, stream-lifecycle 11 | 2 + 1 | целы; завершение и архив без e2e — scode, флаги (MA6), UC; цепочку `completed` — streams-topic; принято |
| Ментор: заявки | streams-enroll | «12.», «13.» | цел |
| Ментор и организатор: группа студентов | streams-group 31 | 6 | цел |
| Ментор: программа | streams-catalog | «ментор: программа → … шаг» | цел |
| Ментор: итоги, снятие | mentoring 7 | 2 | цел |
| Ментор: бездействие | streams-inactivity 9 | 2 (Job 5-го и 7-го дня) | цел |
| Организатор: пересмотр выпускников | streams-alumni-review 6 | 1 | цел |
| Организатор: сообщество | community-groups 3 | 1 | цел; дыра C — T-DEBT-27 |
| Эффекты сборки | — | перезапуск: entry «💬 Отзывы…», streams-group «после перезапуска…»; `/link` и deep link: courses ×2, streams-catalog «/link…», streams-enroll «7.»; часы и задания: inactivity, alumni-review, topic ×3, session ×2; порядок апдейтов: dev-persona «порядок…»; группа: streams-group, streams-topic; dev-персона: dev-persona ×2 | целы |

## Доставка

Временная запись в `UiNotifier` (откачена), прогон каждого e2e и `src/ui/*.test.ts` отдельно: все 29 личных уведомлений доставляются тестами HEAD. Четыре `questionnaire*` доставляет только `open-school-bot-questionnaire.test.ts` (Ф8 не меняла); в брифе тесты «уведомления > «продолжим»…» ошибочно приписаны `wish-questionnaire.e2e`. Темы потока — через места сообщества, streams-topic.

Мутации «лишний получатель» — все пойманы ниже: D1 `AbandonmentRecipientsDqs` (студент — адресат при своём уходе) → `abandonment-recipients.dqs.test.ts` «self + voluntary…»; D2 `StreamTopicLeaversDqs.toWarn` — все кандидаты → `stream-topic-leavers.dqs.test.ts` и два оставленных streams-topic; D3 `SchoolStudentDqs.live` — все записи → `school-student.dqs.test.ts` ×3, streams-group «ушёл студент…».

Мутации оболочки (операторы скрипта, весь `./runners/u7-bot`): S1 `аргумент → []` `update-dispatcher.ts:42` — 1 падение; S2 «без присваивания поля» `open-school-bot.ts:207` — 45; S3 `repeat-signals.ts:38` `windowMs` — 5; S4 `config.ts:167` `TEST_SCHOOL.mentors → ['organizers']` — 2; S5 `open-school-communities.community.ts:16` `reactions → ['signals']` — тесты зелёные, `docs:gen --check` красный (перепроверка Б-7 шага B); S6 `includes → первый` `telegram-guests.ts:142` — 2.

## Выборка «где покрыто»

50 строк из 208 (24 %): A1 16 из 79, A2 26 из 105, B 8 из 24; 14 — мутацией (MA1–MA6, MB1–MB5, MC1, D1–D3). Неверных нет; частично — 3 (две ссылки A1 из таблицы выше; A2 peer-review-notifications «потока нет» — в пакете та же ветка «отказ `load` → нет доставки», пример про задачу). Список строк и вердиктов — в последнем сообщении ревьюера (скрипты — `scratchpad/rv/` сессии, не хранятся).

## Шаг B, полнота, числа

- Ни один тест оболочки или мира не удалён со ссылкой на e2e; якоря брифа целы; `equivalence.test.ts` держал только uuid-литералы мира; решение по `markdown.test.ts` верно.
- Удалённых `it` без строки — 0 (221 имя из diff, 13 сверены вручную).
- `CI=true bun test ./runners/u7-bot` — 984 pass, 76 файлов; e2e 74 теста, 24 файла, 12,49 с; `Bun.sleep` 112 → 35, в e2e 107 → 30. «До» 1215 — база трека, на `a1db98fd6` было 1214 (в Ф5 удалён `mentor.integration`).

## Сомнения шагов — вердикты ревьюера

A1 `stream-lifecycle` (завершение и архив — один путь с запуском) — принять; A1 паузы в оставленных «Д» — оставить (В-5); A1 `streams-create` «по зоне школы» — оставить (зона школы — эффект сборки); A1 «8.» — minor 2; A2 study-hub, entry Б-9, student-dmg — согласен; A2 мутация B — эквивалентна; B `open-school-bot-story` «dev-чат с персоной» — оставить оба уровня; B валидатор в `src/` — вне границ Ф8.

## Не просмотрено

Оставленные e2e на Б-20 — выборочно (school, mentoring, streams-inactivity, streams-group, streams-alumni-review, study-hub, stream-lifecycle, streams-create, шапки); дыра C мутацией не воспроизведена; `tslint`, `arch:check`, полный `docs:gen --check` на HEAD не запускались; `wish-legacy-records.integration.test.ts` подробно не разобран; проводку сборки повторно не прогонял.

## Сомнение и кандидаты в машинную проверку

- Сомнение: пара «`/start` перебивает ввод» — пункт в `discussion.md` `dmg-ui` (тест пакета «команда перебивает ожидание ввода»), в проекте оставить один e2e.
- Б-20 (повторяется Ф6–Ф8) — `arch:check`: литерал `toContain` в e2e есть в `__snapshots__` раннера.
- «Д» — `test`: наблюдатель `UiNotifier` в мирах бота и итоговая проверка «каждое уведомление `OpenSchoolBotUiAppDef` доставлено хотя бы одним тестом»; первый запуск ловит `studentGroupSetup`.
