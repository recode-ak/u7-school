# Решения Ф6 · courses
Тестов до → после: 78 → 63 (`CI=true bun test ./frontend/courses`; прогонов, `it.each` считан по строкам)

Проверки: `biome check` — чисто; `tsc --noEmit -p frontend/courses/{logic,chat}` — чисто; превью `open-school-bot.preview.test.ts` — 444 pass, 0 fail.

## Мутации
«До» — тесты из `HEAD`; «после» — текущие. Мутация, прогон и откат — одной командой под `flock`.

| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| A | `courses/chat/.../stream-invite.view.ts`: «Запись свободная.» → «Запись свободная!» | view: «набор без ключа — «Запись свободная.»» | снимки превью `streamInvite module`, `streamInvite noMentor` |
| B | там же: проверка `acceptsEntry` не срабатывает при `isEnrolling` (`!acceptsEntry && isEnrolling`) | view: «вход закрыт …» | снимок `streamInvite closed` |
| C | там же: из ветки «заявка + ключ» убрана строка про ключ (`\n${KEY_NEEDED}`) | view: «поток идёт со словом …» | снимок `streamInvite running` |
| C2 | там же: ветка «заявка без ключа» печатает строку про ключ | не падает (старый тест не проверял ключ) | view: «поток идёт без слова — про заявку сказано, про ключ нет» (усилен) |
| D | `stream-invite.scode.ts`: доступность «Записаться» по `data.isEnrolling` вместо `acceptsEntry` | «поток идёт (вход заявкой) …» | «поток идёт (isEnrolling false, acceptsEntry true) — «Записаться» доступна …» |
| E | `stream-invite.scode.ts` / `course-card` / `module-card` / `course-wish` / `module-wish`: отказ чтения глотается (`return ok(...)` вместо `return err`) | шесть тестов «отказ …» | не падает — Б-9 (проброс); убрать `if (!x.ok) return x;` совсем — ошибка `tsc` TS2339 (`value` у `Err`), проверено на `module-card.scode.ts` |
| F | `platform/domain/src/wish/wish-selection.dqs.ts`: `current()` без `isActive()` | course-wish: «активное желание не первое в списке …» | домен `wish-selection.dqs.test.ts`: «находит активное, даже если оно не первое (завершённые раньше)», «только завершённые — нет текущего» |
| G | `module-wish.scode.ts`: `cancel` всегда скрыт | module-wish: «expressed — можно отменить …», две проводки отмены | те же две проводки отмены («с подтверждением …», «гонка WISH_NOT_FOUND …») |

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `frontend/courses/chat/src/answer-invite/stream-invite.view.test.ts`: «набор без ключа — «Запись свободная.»» | Б-20 | текст ветки «набор без ключа» | снимок примера `streamInvite module` / `noMentor`, буква A |
| там же: «поток идёт со словом — про заявку сказано, слово названо» | Б-20 | текст ветки «заявка + ключ» | снимок `streamInvite running`, буква C |
| там же: «вход закрыт (завершён или архив) — «🔒 Набор на поток закрыт.», про заявку ничего» | Б-20 + Б-15 | приоритет «вход закрыт» над «идёт» | снимок `streamInvite closed` (в примере `isEnrolling: false, acceptsEntry: false`), буква B |
| `frontend/courses/logic/src/answer-invite/stream-invite.scode.test.ts`: «отказ getStream — экран закрыт отказом с кодом потока» | Б-9 | проброс отказа чтения | `return stream` — проброс; без него `tsc` TS2339 (буква E) |
| там же: «отказ чтения цели — экран закрыт отказом с кодом курса» | Б-9 | то же | то же (E) |
| там же: «отказ listUserWishes — экран закрыт отказом…» | Б-9 | то же | то же (E) |
| там же: `it.each` «поток %s (acceptsEntry false) — отключено с причиной» — строка `archived` | Б-6 | `status` кодом не различается, решает `acceptsEntry` | остаётся строка `completed` (переписана в отдельный `it`) |
| `frontend/courses/logic/src/browse-courses/course-card.scode.test.ts`: «курса нет — экран закрыт отказом COURSE_NOT_FOUND» | Б-9 | проброс отказа `getCourse` вне списка | проброс; `tsc` (E) |
| `frontend/courses/logic/src/browse-courses/module-card.scode.test.ts`: «отказ чтения модуля — экран закрыт отказом MODULE_NOT_FOUND» | Б-9 | проброс отказа `getModule` | проброс; `tsc` (E) |
| `frontend/courses/logic/src/wish-course/course-wish.scode.test.ts`: «активное желание не первое в списке — состояние по активному…» | Б-3 | выбор активного желания (домен `WishSelectionDqs`) | `platform/domain/src/wish/wish-selection.dqs.test.ts`: «находит активное, даже если оно не первое (завершённые раньше)», буква F; код экрана берёт именно `WishSelectionDqs.current` через `TargetWish.of` |
| там же: «отказ getCourse — экран закрыт отказом с кодом курса» | Б-9 | проброс | E |
| там же: «отказ listUserWishes — экран закрыт отказом: без статуса он бессмыслен» | Б-9 | проброс | E |
| `frontend/courses/logic/src/wish-module/module-wish.scode.test.ts`: «expressed — можно отменить, «Хочу» скрыто» | Б-6 | `TargetWish.of`/`cancel` для `expressed` на модуле — тот же код, что у курса | course-wish: «expressed — можно отменить; «Хочу» скрыто»; проводка модуля — «с подтверждением — cancelWish только с целью-модулем …» (буква G) |
| там же: «отказ getModule — …», «отказ listUserWishes — …» | Б-9 | проброс | E |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| stream-invite.view.test.ts: «поток идёт — «Поток уже идёт — запись по заявке, решит ментор», «набор закрыт» нет» | → «поток идёт без слова — про заявку сказано, про ключ нет»: `toContain('по заявке')` + `not.toContain('ключ')` | ветки «идёт без ключа» в примерах нет, остаётся; полный литерал `STREAM_ENROLL_TEXTS.byRequest` заменён фрагментом; отрицание «закрыт» (Б-15) убрано, а «нет ключа» — требование ветки (мутация C2) |
| stream-invite.scode.test.ts: «поток идёт (вход заявкой) — «Записаться» доступна, текста «набор закрыт» нет; переход на экран записи» | → «поток идёт (isEnrolling false, acceptsEntry true) — «Записаться» доступна: решает вход, а не набор»: данные + доступность | убраны дубль перехода (есть в «набор идёт …») и отрицание по JSON (Б-15); остаётся единственная проверка, что доступность считается по `acceptsEntry` (мутация D) |
| stream-invite.scode.test.ts: `it.each(['completed','archived'])` | → один `it` «вход закрыт (acceptsEntry false) — отключено с причиной» | Б-6 |

## Новые якоря (тесты, названные в «где покрыто»)
| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `platform/domain/src/wish/wish-selection.dqs.test.ts`: «находит активное, даже если оно не первое (завершённые раньше)» | course-wish «активное желание не первое» |
| `frontend/courses/logic/src/wish-course/course-wish.scode.test.ts`: «expressed — можно отменить; «Хочу» скрыто» | module-wish «expressed» |
| `frontend/courses/logic/src/wish-module/module-wish.scode.test.ts`: «с подтверждением — cancelWish только с целью-модулем, stayed, затем «желания нет»» | module-wish «expressed» (проводка отмены) |
| снимки превью `streamInvite course / module / noMentor / running / closed` | три удалённых `it` view |

## Дыры, дубли вне границ, сомнения
- Оставлено без изменений (ncode): `wish-invited.ncode` (4 `it`), `wish-confirmed.ncode` (2 `it`) — транзитные отказы убраны ещё массовым проходом; `catalog-title.test.ts` (5 прогонов) — юнит обёртки над `LevelTitle` (тест `level-title.test.ts` проверяет стиль «каталог» с теми же настройками, но не конкретный `LEVEL_PREFIX` и флаг в `catalog-title.ts`), `numbered` — единственная проводка обёртки.
- Карточки (`course/module/stage/project/lesson-card.scode`) — каждый `it` держит свою ветку: открытие, «карточки нет» (`ok({})`), перелистывание, own availability (`Visible.when`), переход с параметрами из данных; повторов нет.
- Дыра: «Отменить желание» на модуле без подтверждения (`confirm` в `module-wish.screen.ts`) не проверен ни одним тестом; у курса `confirm` проверен («без подтверждения — confirm, cancelWish не вызван»). Объявляет `confirm` Def (`platform/ui`).
- Дыра: `TargetWish.SHOWN` (`fulfilled → none`) ни одним тестом не проверен (`fulfilled`-желание в списке нигде не подаётся).
- Сомнение (прод-код, не менял): шапка `module-card.scode.ts` говорит «Модуля нет в программе или отказ его чтения — данных карточки нет», а код возвращает отказ чтения как есть (`return module`) — комментарий противоречит коду.
- ФР-2 / тест-киты: не затронуты; тестов, держащих подписи исходов `review-texts.ts`, в `courses` нет.
