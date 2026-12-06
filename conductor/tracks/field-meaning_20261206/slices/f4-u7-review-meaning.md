# Бриф среза: u7-school / Ф4 — смысл и сообщения текста отзыва в домене, форма отзыва без рукописных текстов

Трек `field-meaning_20261206`, режим «По образцу Ф3» ([бриф Ф3](./f3-u7-stream-meaning.md)). Закрывает ФР-11, ФР-12 (отзыв), критерий 3 [spec](../spec.md). Бриф — оркестратор (Opus), 2026-12-06. Тесты и реализация — flash одним шагом (red → green), ревью — Opus.

**Базовая линия** (`5ecce1612`, checkpoint Ф3 `f24d509a2`): `bun run check` — 6304 pass; граф 512 узлов / 855 рёбер.

## Решение В-1 (Нурболат, терминал, 2026-12-06)

Вопрос: снять ли `F.sensitive` с текста отзыва, чтобы форма шла через `fields`. Метка не прячет отзыв в приложении, она маскирует его в логе операций: лог обходит Policy, хранит прежние версии при перезаписи (патч 90 дней), а для расследования текст не нужен. **Выбрано A — маску оставить**, форма отзыва — на своём `input` со схемой домена. Переиграть (D: снять метку, форма через `fields`) — строка state и `review.sensitive.test.ts`; уже записанное в лог останется.

## Расхождения плана с платформой

| # | Что в плане | Что в платформе и коде | Как решено |
|---|---|---|---|
| Р-А | «Форма `write` экрана `review-input` через `fields`». | Вход `CreateReview.text` — поле state с `F.sensitive` (маска oplog). Форма из `fields` над чувствительным полем маскирует тексты замечаний — «Значение не подходит» (`SchemaCheck`, D-UI-151 (4)); своя схема без метки — бросок при определении. Сегодня экран нарочно ставит свою схему без метки, чтобы человек видел «Отзыв — от 10 символов…» (`review-input.screen.ts:106`). | **В-1 → вариант A**: смысл и оба сообщения — в `ReviewTextSchema` домена; экран остаётся на своём `input`, но берёт схему домена, без рукописных текстов; мост `F.meaning` удалён. В `dmg-ui` — запись `DISC-UI`: форма из UC над чувствительным полем с человеческими сообщениями. |
| Р-Б | ФР-11: «сообщения проверок … заменяют технические». | Домен: «Отзыв слишком короткий», «Отзыв слишком длинный» (`review.state.ts:12-13`) — их никто не закрепляет; человеческие тексты — только в экране (`:111-117`). | Тексты экрана переезжают в домен дословно, из констант `REVIEW_TEXT_MIN_LENGTH`/`MAX`. |

## Границы

**Правим:**
- `platform/domain/src/peer-review/review/review.state.ts` — `ReviewTextSchema`: смысл и сообщения.
- `platform/ui/src/peer-review/write-reviews/review-input.screen.ts` — `input` действия `write`.
- Тесты: `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts` (таблица поля, F1); новый `platform/domain/src/peer-review/review/review.meaning.test.ts` (JSON Schema, D1).

**Не трогаем:** `review.sensitive.test.ts` (остаётся зелёным без правок), прочие экраны `peer-review`, 15 ключей строк `input` экранов и уведомлений, `dmg-core`, `dmg-ui` в `node_modules`, снимки превью (`-u` запрещён), `data/`, `conductor/`.

## Решения брифа

**Р-1. Смысл — в `ReviewTextSchema`** (уровень Vo, как `VenueVo` Ф3):
```
v.pipe(
  F.meaning(v.string(), { label: 'Отзыв', hint: 'Конкретно: что помогло, что можно улучшить' }),
  v.minLength(MIN, `Отзыв — от ${MIN} символов. Напиши чуть подробнее.`),
  v.maxLength(MAX, `Спасибо за развёрнутость, но лимит — ${MAX} символов. Пожалуйста, сократи отзыв.`),
)
```
- Тексты — дословно из экрана (видимых изменений нет). DOM-20: слов канала и эмодзи нет.
- Примера нет: поле state чувствительное (UI-26, пример у чувствительного поля — ошибка определения).
- `ReviewTextSchema` остаётся без `F.sensitive` (метка — на поле state; `review.sensitive.test.ts`).
- `ReviewState.text`, вход `CreateReview`, выход `GetMyReview`, `ReviewSnapshotSchema` наследуют смысл без правок.

**Р-2. Экран.** `write.input`: `v.object({ text: v.pipe(ReviewTextSchema, v.description('Текст отзыва')) })` — схема домена без метки `F.sensitive`, `description` по UI-14. Комментарий о маске сохранить и уточнить: метка `F.sensitive` спрятала бы тексты замечаний (`SchemaCheck`), поэтому не `fields` — ссылка на `DISC-UI`. Импорт `ReviewTextSchema` — из `@u7-scl/domain/peer-review/contract` (добавить экспорт, если нет). Импорты `REVIEW_TEXT_MIN_LENGTH` остаются, если нужны примерам (`LONG_TEXT`). Ручных `v.title`, `v.minLength`/`v.maxLength`, `F.meaning` в экране нет.

**Р-3. `fieldHint`** в `platform/ui/src` после среза нет (`grep` пусто; мост `55a5852` — последнее упоминание).

## Сценарии тестов

TST-09: проверяется код проекта. Уроки Ф3: тексты закрепляются один раз — в форме; в домене — только то, что форма не показывает, и JSON Schema.

- **F1** (`review-input.scode.test.ts`, характеризация — зелёная до реализации): `actionOf(screen, 'write').fields` `toMatchObject` — `[{ name: 'text', label: 'Отзыв', kind: 'string', optional: false, hint: 'Конкретно: что помогло, что можно улучшить', limits: { minLength: REVIEW_TEXT_MIN_LENGTH, maxLength: REVIEW_TEXT_MAX_LENGTH } }]`; поле без `secret` и без `example`. Хелпер `actionOf` — по образцу `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts:94`. Существующие тесты замечаний (`:279-305`) не трогать — они закрепляют сообщения.
- **D1** (`review.meaning.test.ts`, red): `toJsonSchema(CreateReviewUcDef.input).properties.text` — есть `title`, `hint`, `sensitive: true`, нет `examples`. Образец — `platform/domain/src/stream/stream/stream.meaning.test.ts` («смысл в JSON Schema входа»). Точные тексты не закреплять.
- **D2** (red): `v.safeParse(CreateReviewUcDef.input, …)` с текстом короче минимума и длиннее максимума — `issues[0].message` равен человеческим текстам. Отличие от F1: путь UC (сервер, бот без формы). Один `test.each`, тексты — из тех же шаблонов с константами.

## Было → станет

| Было | Станет |
|---|---|
| `ReviewTextSchema`: «Отзыв слишком короткий» / «Отзыв слишком длинный», без смысла. | Смысл (подпись, подсказка) и человеческие сообщения (Р-1). |
| Экран: `F.meaning(v.pipe(v.string(), v.minLength(…), v.maxLength(…), v.title('Отзыв'), v.description(…)), { hint })`. | `v.pipe(ReviewTextSchema, v.description('Текст отзыва'))`. |
| Ответ UC на вход вне пределов (`INPUT_VALIDATION`) — технический текст. | Тот же человеческий текст, что в форме. |

**Видимых различий в форме нет.**

## Сохраняемое поведение

- Снимки превью `reviewInput` совпадают байт в байт: `git diff --stat runners/u7-bot/src/ui/__snapshots__` пусто.
- Тексты замечаний формы — как сейчас (`review-input.scode.test.ts:279-305` зелёные без правок).
- Маска oplog на входе UC — как есть (`review.sensitive.test.ts` зелёный без правок).
- Граф: 512 узлов / 855 рёбер, нарушений нет.

## Шаги

1. **flash (`dmg-ui-author`), одна сессия:** (а) тесты F1, D1, D2 → прогон, отчёт: F1 зелёный, D1/D2 красные; (б) домен Р-1; (в) экран Р-2; гейт.
2. **Оркестратор:** гейт, `git diff --numstat`, критерии; запись `DISC-UI` в `dmg-ui`.
3. **`dmg-reviewer` (Opus).**

## Критерии приёмки

1. `bun run check` зелёный, рост — только F1, D1, D2; `arch:check`, `dmg:check`, `graph` — 512/855, нарушений нет.
2. `grep -rn "fieldHint" platform/ui/src` пусто; `grep -n "v\.title\|F\.meaning\|minLength\|maxLength" platform/ui/src/peer-review/write-reviews/review-input.screen.ts` пусто.
3. `grep -rn "слишком короткий\|слишком длинный" platform/domain/src` пусто.
4. `git diff --stat runners/u7-bot/src/ui/__snapshots__` пусто; `review.sensitive.test.ts` и тесты замечаний формы не тронуты.
5. `git diff --stat` — в границах.

## Правила (ID)

`dmg-core`: DOM-20, D-119, MAN-02, MAN-03, TST-08, TST-09. `dmg-ui`: D-UI-151, UI-14, UI-26. Проект: `conductor/architecture/rules.md`, `frontend.md`.

## Отчёты

### Тесты и реализация (`dmg-ui-author`, flash), 2026-12-06

Один круг. До кода: F1 зелёный (28 pass в файле формы), D1 и D2 красные. После: check 6308 pass, граф 512/855, снимки не тронуты. Отступлений нет; экспорт `ReviewTextSchema` из `contract.ts`.

### Ревью (`dmg-reviewer`, Opus), 2026-12-06

blocker 0, major 1, minor 4, question 1. Решения оркестратора: D2 удалить (тавтология: та же схема, тексты держит форма, код отказа — `create-review.uc.test.ts`; урок для брифов — не заказывать доменный тест текстов, которые закрепляет форма); комментарии — без ссылок на ФР трека, причина «не `fields`» названа полностью; `actionOf` в старом тесте; `sensitive` в JSON Schema D1 — оставить, как в Ф3 (договор графа, не `SensitiveMask`). Правки — flash одним кругом; ссылку на запись `discussion.md` `dmg-ui` в коде (DOC-07: записи нет в установленном `dmg-ui` 0.19.0) оркестратор заменил на D-UI-151 (4). check 6306 pass.

