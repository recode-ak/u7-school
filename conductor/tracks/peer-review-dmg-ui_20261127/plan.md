# План: `peer-review-dmg-ui_20261127` — контроллер `peer-review` на `dmg-ui`

[Spec](./spec.md). Процесс — [workflow.md](../../workflow.md), роли — [agents.md](../../architecture/agents.md), режимы — [phase-modes.md](../../architecture/phase-modes.md). Гейт фазы — `bun run check`, `arch:check`, `dmg:check`, `graph` без нарушений.

## Модели и усилие

По Р-3 spec ([token-economy.md](../../architecture/token-economy.md) § 2).

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 Спайк «беседа и текст» | Спайк — сработает ли ввод с полями из адреса, отказ схемы без потери контекста, черновик после ухода в старое; снимает только запуск | Opus | — | Opus (одноразовый тест) | — |
| Ф2 Домен | Стандарт — контракт домена, граница доверия | Opus | Sonnet | Opus (`dmg-domain-author`) | Opus |
| Ф2б `dmg-ui` (условная) | Стандарт — API пакета | Opus | Sonnet | Opus | Opus |
| Ф3 `writeReviews` | Стандарт — первый экран с вводом текста, эталон для следующих | Opus | Sonnet | Sonnet (`dmg-ui-author`) | Opus |
| Ф4 Отзывы потока и уведомления | По образцу (экран) + Стандарт (уведомления) | Opus | Sonnet | Sonnet; удаление старых сторис — flash | Opus |
| Ф5 Мост | Стандарт — недоверенные код и текст | Opus | Sonnet | Sonnet | Opus (+ аудит) |
| Ф6 Удаление и данные | По образцу — таблица TST-08 готова | Opus | — | flash; пересмотр e2e — Sonnet | Opus |
| Ф7 Документы и итог | По образцу | — | — | Opus (оркестратор) | Opus |

---

## Фаза 1: Спайк «беседа и текст» [checkpoint: db58584]

- [x] Task: Базовая линия — `bun run check`, `CI=true bun test`; числа — в `summary.md` (51bdca9)
- [x] Task: Бриф Ф1–Ф2 (`dmg-tech-lead`): вопросы спайка, «было → стало», ID правил — [slices/f1-f2-spike-domain.md](./slices/f1-f2-spike-domain.md)
- [x] Task: Спайк — одноразовый тест на `RuntimeKit` и беседе мессенджера, код выбрасывается
    - [x] а) действие `uc: createReview`: `campaignId`, `recipientId` — из адреса, `text` — от человека
    - [x] б) отказ схемы 10–3500 — переспрос без потери адреса и черновика
    - [x] в) экран-перезапись с длинным текущим текстом — CH-01, усечение
    - [x] г) черновик после `/start` в старое и возврата по ссылке — дефект ли самого `dmg-ui`
- [x] Task: Вывод спайка в бриф (да/нет по а–г); решение «Ф2б нужна или нет» (Р-4) записано
- [x] Task: Conductor - User Manual Verification 'Фаза 1: Спайк' (Protocol in workflow.md)

**Приёмка:** ответы а–г записаны в бриф; решение по Ф2б с причиной; базовая линия в `summary.md`.

## Фаза 2: Домен `peer-review` [checkpoint: a2084c9]

- [x] Task: Red (`dmg-test-designer`): пределы схемы поля `text`, экспорт констант в `contract` (`visible` — в Ф3) (0205f24)
- [x] Task: Реализация (`dmg-domain-author`, Р-10) (0205f24)
    - [x] константы `REVIEW_TEXT_MIN_LENGTH` / `MAX_LENGTH` — в `contract`; `v.minLength`/`v.maxLength` у поля `text`
    - [x] судьба `validText` и `TEXT_INVALID` — по брифу; удалённые тесты — строкой TST-08 «что защищал → где покрыто»
    - [-] ~~`visible: true` у четырёх UC~~ — перенесено в Ф3 (П-4 брифа: UI-11/UI-12, флаг и потребитель — в одном коммите)
    - [x] комментарий-указатель у `listMyReviews` → `conductor/roadmap/my-profile.md`
    - [x] тесты состава модуля (перечни UC, ошибок, `visible`) — по `grep` на все `*.test.ts`
- [x] Task: Ревью (`dmg-reviewer`) (0205f24)
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Домен' (Protocol in workflow.md)

**Приёмка:** `CI=true bun test platform/domain/src/peer-review backend/peer-review` зелёный; пределы — одно число (в `contract`); поле `text` с `minLength`/`maxLength`; гейт зелёный.

## Фаза 2б (условная): `dmg-ui` — не нужна

Только если спайк Ф1 показал дефект самого пакета (Р-4). **Спайк дефекта не показал** (бриф, «Прототип»): фаза вычеркнута, строка — в `summary.md`.

- [ ] Task: Бриф в репо `dmg-ui` (порядок — `conductor/architecture/platform-edit.md`), решение `D-UI-N`
- [ ] Task: Red-тесты пакета, реализация, документы, пример учебного проекта
- [ ] Task: Тег и подъём u7-school — **с подтверждения Нурболата** (push и тег); номер решения в документах u7-school — после подъёма
- [ ] Task: Conductor - User Manual Verification 'Фаза 2б: dmg-ui' (Protocol in workflow.md)

**Приёмка:** тесты пакета зелёные, тег поставлен, `check` u7-school зелёный на новой версии.

## Фаза 3: Описание и код — сторис `writeReviews` [checkpoint: a7eeefed4]

- [x] Task: Бриф Ф3 (`dmg-tech-lead`): состав экранов, `leads`, перечень тестов, закрепляющих состав набора (`grep` по `*.test.ts`) — [slices/f3-write-reviews.md](./slices/f3-write-reviews.md)
- [x] Task: `visible: true` у `createReview`, `getMyReview`, `getMyCampaigns`, `getCampaignRecipients` — в коммите с экранами-потребителями (П-4 брифа Ф1–Ф2) (a1e3678)
- [x] Task: Каркас `dmg-core gen` (`platform/ui/src/peer-review/`, `frontend/peer-review/{logic,chat}`) вместе с первым экраном (пустой модуль — UI-37) (a1e3678)
- [x] Task: Red (`dmg-test-designer`): `RuntimeKit` и снимки (a1e3678)
    - [x] хаб: страницы, возврат на ту же страницу, ✅, метрики `M/K (N дн.)`, тексты по паре «роль — исход»
    - [x] кампания: адресаты с ролью и ✅; единственный адресат из хаба — сразу ввод
    - [x] ввод и перезапись: 10–3500, усечение длинного текущего текста, `daysLeft 0`, `NOT_FOUND` — экран отказа с путём в хаб
    - [x] справка — экран с «Назад», `hint` ввода
- [x] Task: Реализация (`dmg-ui-author`): экраны хаб, кампания, ввод, справка; тексты профилей кампаний — в представления; подключение в набор и сборки оболочки (a1e3678)
- [x] Task: Ревью (`dmg-reviewer`) и аудит (`dmg-security-auditor`): лог без текста отзыва (ERR-07), адрес недоверенный (a1e3678)
- [x] Task: Conductor - User Manual Verification 'Фаза 3: writeReviews' (Protocol in workflow.md)

**Приёмка:** ФР-2, ФР-3 покрыты тестами и снимками; снимок перезаписи с длинным текстом проходит CH-01; в логах и снимках нет текста отзыва; без `legacy-ui`, `MdText`, `init(resolve)`, `!`-полей, `AsyncLocalStorage`; гейт зелёный.

## Фаза 4: Отзывы потока и уведомления [checkpoint: 399a6004d]

- [x] Task: Бриф Ф4 (`dmg-tech-lead`): S07, три уведомления, порт выходов моста, удаление старых сторис — [slices/f4-scope-reviews-notifications.md](./slices/f4-scope-reviews-notifications.md) (958b4da)
- [x] Task: Каркас и Def (`dmg-ui-author`): генератор, приложение и реестры, `LEGACY_EXIT_CODES` и `CONVERSATION_EXITS` (П-26 брифа; перенесено из Ф5) (e48050c)
- [x] Task: Red (`dmg-test-designer`): S07 (группировка по адресатам, лейбл исхода автора-студента, страницы целыми отзывами, выход «К потоку» с `streamId`); три уведомления (субъекту, ментору, «новый отзыв») (e48050c)
- [x] Task: Реализация (`dmg-ui-author`): сторис `readScopeReviews`, три `NotificationDef` со ссылками (приглашение → кампания, новый отзыв → отзывы потока), получатели из события, без Telegram — пропуск (e48050c)
- [x] Task: В этой же фазе удалить `InviteStory`, `ReviewNotifyStory`, их тесты, `peer-review-notify.e2e.test.ts`, переписать `peer-review-campaign.e2e.test.ts` (П-31) — строками TST-08 (e48050c)
- [x] Task: Ревью (`dmg-reviewer`) (e48050c)
- [x] Task: Conductor - User Manual Verification 'Фаза 4: Отзывы потока и уведомления' (Protocol in workflow.md)

**Приёмка:** приглашения и «новый отзыв» доходят ровно один раз (e2e); перезапись отзыва уведомления не даёт; ссылки открывают экраны; `grep "InviteStory|ReviewNotifyStory"` по `controllers/peer-review` и `tests` пуст (у `questionnaire` свой `InviteStory`); гейт зелёный.

## Фаза 5: Мост `peer-review` [checkpoint: 6378c558e]

- [x] Task: Бриф Ф5 (`dmg-tech-lead`): мост-контроллер, `hold` по показу беседы, `/cancel` беседе, коды прошлых сообщений, e2e — [slices/f5-bridge.md](./slices/f5-bridge.md) (147ccafe2)
- [x] Task: Red (`dmg-test-designer`): мост-контроллер и e2e (e6940040)
- [x] Task: Реализация (`dmg-ui-author`) (e6940040)
    - [x] `PeerReviewBridgeController`, якорь `peer-review/bridge` в `BRIDGE_PATHS`
    - [x] кнопка меню «💬 Отзывы» — прежние `action`, `priority`; видна только при живых кампаниях (`getMyCampaigns`)
    - [x] коды: `peer-review:scope-reviews:view:<id>` → отзывы потока; `peer-review:campaign:list:<id>` → кампания (только своя живая, П-39); прочие и не uuid → хаб
    - [x] якорь `hold` по показу беседы (`ChatWrites`, П-34), `/cancel` на якоре — беседе (П-35)
    - [-] ~~выходы «К потоку» (`streamId`) и главное меню — `LEGACY_EXIT_CODES`~~ — перенесено в Ф4 (П-26 брифа Ф4)
    - [x] код кнопки карточки потока — в константы моста (`bridge.codes.ts`), импорт в `streams/view-stream.story.ts` (Р-11)
- [x] Task: Ревью (`dmg-reviewer`) и аудит (`dmg-security-auditor`) (e6940040)
- [x] Task: Conductor - User Manual Verification 'Фаза 5: Мост' (Protocol in workflow.md)

**Приёмка:** e2e — «💬 Отзывы» карточки потока открывает отзывы, «К потоку» возвращает; кнопка меню только при живых кампаниях; текст после `/start` с экрана ввода не попадает в отзыв; `/link` на живом экране — беседе; гейт зелёный.

## Фаза 6: Удаление и данные [checkpoint: fd5901b64]

- [x] Task: Таблица TST-08 до удаления (оркестратор): unit, 6 e2e `peer-review-*`, миры — бриф [slices/f6-removal-data.md](./slices/f6-removal-data.md), пробел G1 закрыт примером (f0e1f3873, dcae3f31c)
- [x] Task: Перенос S08 из `ui-spec.md` в `conductor/roadmap/my-profile.md` — до удаления (Р-2); кандидат `[?]` — тоже здесь (П-51) (dcae3f31c)
- [x] Task: Удаление: `PeerReviewController`, сторис, `review-render.ts`, `campaign-profiles.ts`, `ui-spec.md`, `Routes.peerReview`, опция в `create-ui-app.ts`; перенос `testCallers` в `controllers/shared` (Р-11) (0442471ef)
- [x] Task: `dmg-data-keeper`: сессии `data/bot` с якорями `peer-review`, снимки `data/conversations/` — только чтение копий; тест совместимости (559d3fc86)
- [x] Task: Ревью (`dmg-reviewer`) — принять с правками (eacc76d8c)
- [x] Task: Conductor - User Manual Verification 'Фаза 6: Удаление и данные' (Protocol in workflow.md) (fd5901b64)

**Приёмка:** `grep "controllers/peer-review|PeerReviewController"` пуст; число тестов объяснено таблицей TST-08 без потери поведения (кроме S08 — Р-2); отчёт `data-keeper`; гейт зелёный.

## Фаза 7: Документы и итог [checkpoint: d372a1df5]

- [x] Task: `roadmap/my-profile.md` — S08 полностью, ссылка на последний коммит со старым кодом и e2e; кандидат `[?]` в `tracks.md` — **отклонение:** сделано в Ф6 (П-51, dcae3f31c), в Ф7 — проверка
- [x] Task: `controller-to-dmg-ui.md` (образец экрана с вводом текста), `controllers-transition.md` (`peer-review` переведён), роль `dmg-ui-author` (итог пилота), `docs/ux.md` — при новой концепции (57f23b610; `docs/ux.md` — без новой концепции, не менялся)
- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии, `check`, `arch:check`, `dmg:check`, `graph`, `docs:check` (3738 → 3877, снимков 40 → 79, граф 241/341 → 263/385; 58797cf0e)
- [x] Task: `summary.md` — «было → стало», «чего мост не воспроизводит», таблица TST-08, чек-лист ручной проверки на тестовом мире (8148a9b9c; хвосты — `summary-tails.md`, 46d3b13e2)
- [x] Task: Финальное ревью (`dmg-reviewer`) — блокеров нет, правки приняты (46d3b13e2, 8148a9b9c)
- [x] Task: Conductor - User Manual Verification 'Фаза 7: Документы и итог' (Protocol in workflow.md) (d372a1df5)

**Приёмка:** критерии 8 и 10 spec; финальный гейт зелёный, красные тесты разнесены по категориям workflow.

## Покрытие критериев spec

| Критерий | Фаза |
|---|---|
| 1. `grep` пуст | Ф6 |
| 2. Тесты экранов, снимки, e2e на мосту | Ф3, Ф4, Ф5 |
| 3. Запись, перезапись, отказ без потери контекста | Ф1, Ф2, Ф3 |
| 4. Уведомления без дублей, ссылки | Ф4 |
| 5. Отзывы потока и «К потоку» | Ф4, Ф5 |
| 6. Кнопка меню при живых кампаниях | Ф5 |
| 7. Текст после ухода в старое — не в отзыв | Ф5 |
| 8. Заготовка «Мой профиль», указатель | Ф2, Ф6, Ф7 |
| 9. Гейт | каждая фаза, Ф7 |
| 10. `summary.md` | Ф7 |

## Риски

- Дубль уведомлений — старые сторис удаляются в Ф4, не позже.
- Тесты, закрепляющие состав набора и UC (урок `courses`), — перечень в брифе Ф3.
- Человек посреди ввода при выкатке получит меню, текст теряется — «чего мост не воспроизводит»; выкатка — с бэкапом.
- `listScopeReviews` — `allowAll` по uuid потока (как сейчас) — отметка аудита, не блокер.
