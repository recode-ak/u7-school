# Вход для треков «Переход контроллеров на `dmg-ui`»

**Назначение:** порядок перехода оставшихся контроллеров бота после вехи `school` и что обязана учесть spec каждого. Контроллеры идут после треков сторис: образец — `school` на новой форме сторис ([итог](../archive/school-stories-form_20261121/summary.md)). Этап 3, п. 2 [roadmap.md](../roadmap.md). Образец — веха `school`: [ui/controller-to-dmg-ui.md](../architecture/ui/controller-to-dmg-ui.md) и итог трека `dmg-ui-school` (`summary.md`).

> Статус: **заготовка**. Один контроллер — один трек. Размеры — строки кода без тестов на 2026-11-18.

---

## 1. Порядок

| # | Контроллер | Строк | Что внутри | Почему здесь |
|---|---|---|---|---|
| 1 | `courses` | 1837 | каталог курсов, желание учиться (приглашение, подтверждение) | **переведён** — трек `courses-dmg-ui` (2026-11-27): модуль UI `courses`, мост-контроллер `course`, ссылки `/link` и `/start <код>` |
| 2 | `peer-review` | 1826 | кампании, приглашения, уведомления, «мои отзывы», «отзывы обо мне», отзывы по области | **переведён** — трек `peer-review-dmg-ui` (2026-11-27, [итог](../archive/peer-review-dmg-ui_20261127/summary.md), [spec](../archive/peer-review-dmg-ui_20261127/spec.md)): модуль UI `peer-review`, первый экран с вводом текста, мост-контроллер `peer-review`; «Отзывы мне» — в заготовку [my-profile.md](./my-profile.md) |
| 3 | `streams` | 2417 | каталог потоков, карточка потока, неактивность, группа потока | вход в обучение; `mentor` строится на `ViewStreamStory` — переходит раньше него |
| 4 | `learning` | 1671 | хаб, дерево уроков, шаг, прогресс | главный ежедневный путь студента — когда образец устоялся; текст шага — как сейчас, без блоков (tg-rich отложен) |

Дальше по roadmap: форма по схеме (`dmg-core`) → `mentor` (2093) последним. `questionnaire` (1316) не переводится — его заменяет трек «анкета заново» ([questionnaire-redesign.md](./questionnaire-redesign.md)).

## 2. Что учесть в spec каждого

- **Мост** со старыми контроллерами — из вехи `school`, вход по адресу и выходы с данными — из `courses` ([итог](../archive/courses-dmg-ui_20261126/summary.md)), ввод текста — из `peer-review` ([итог](../archive/peer-review-dmg-ui_20261127/summary.md)); долг моста гасят переход последнего (`mentor`) и замена анкеты (выход «Продолжить анкету» ведёт в старую). Что добавляет переход и первый экран с вводом текста — [controller-to-dmg-ui.md](../architecture/ui/controller-to-dmg-ui.md) §2.
- **Автор UI — роль `dmg-ui-author`**: пилот на `courses` и `peer-review` пройден, роль годна ([agent-roles.md](../architecture/agent-roles.md) §4).
- **Пакет:** кнопка-ссылка (DEBT-UI-46), сведения о человеке в сигнале сообщества (DEBT-UI-47); в `streams` — группа потока: ссылка-приглашение, супергруппа, отклонение заявки (DEBT-UI-25, 27, 28). В `.env.development` группа сообщества и студенческая совпадают — для `streams` развести.
- **Общий код, не UI:** `learning/shared.ts` (`getStudent`, `buildStepList`, тип `StreamDispatch`) берут `streams`, `mentor` и `shared/student-rows.ts`. В треке `streams` — читать как есть; переезд — в треке `learning`, по слоям (`architecture`).
- **Домен:** в `streams` — запрет ментору записываться в свой поток — правило `notStreamMentor` домена `stream` (сделано в Ф4 трека `streams`).
- **`ui-spec.md`** контроллера удаляется в его треке, как в `school`: правда — примеры экранов и snapshot-тесты (D-80).
- **Сценарии**, а не структура: нынешние сторис — источник сценариев (как в `school`); UX и тексты менять можно, серьёзное — согласовать.
- **Раскладка** — по D-OS-7, как `school`: описание — `platform/ui/src/<m>/`, код экранов — пакет `frontend/<m>/logic` (`@u7-scl/fe-<m>`), представления — `frontend/<m>/chat` (`@u7-scl/fe-<m>-chat`), реестры — в пакетах модуля (`<m>-codes.ts`, `<m>-chat.views.ts`), сборки приложения (`AppCodeLoaders`, `AppChatViews`) — в оболочке `runners/u7-bot/src/ui/`; заведение пакетов — [naming.md](../architecture/naming.md), «Фронт». Модуль UI получает имя по цели, а не по каталогу контроллера.
- **Чистота** — критерии `school`: без старого UI (`runners/u7-bot/src/legacy-ui`), `MdText`, `init(resolve)`, полей с `!`, `AsyncLocalStorage` (`UiCodeScanner`).
- **Генератор фронта** (`dmg-core gen` с видами поставщика `dmg-ui`, `ui-module` → `story` → `screen`/`notification`; гайд пакета `docs/guides/gen-kinds.md`). Решено в `courses` (Р-9 [spec](../archive/courses-dmg-ui_20261126/spec.md) трека `courses-dmg-ui`), остальные берут образец:
  - маркер `// gen:exports` в `platform/ui/src/index.ts` есть; набор и сборки оболочки генератор не правит — подключение руками;
  - `gen` — до red-тестов: каркас в начале фазы, парные `*.scode.test.ts` пишет `dmg-test-designer`;
  - имена: фронт-модуль — по цели (`courses`), модуль домена — свой (`course`), мост-контроллер старого механизма — имя прежнего контроллера (`course`);
  - достижимость: экран, в который ведёт только мост, достижим от входа приложения (UI-07, вход и точка `link`); адрес моста граф не видит;
  - канал `web` — вне треков перехода (оболочка бота `web` не берёт).
- **Из входа `dmg-ui` (открытое):**
  - `streams` — путь данных экранов (F-110, D-72): разобрать сценарии, где дешевле готовый ответ (`getStudentProgress`, `getStreamMembers`), где «домен на фронте» (`ReadonlyAr` + DQS; тогда типы проекций уходят из `platform/domain/src/stream/contract.ts`); манифест экрана объявляет основание решения, видно в графе; регресс навигации держат e2e `runners/u7-bot/tests/e2e/stream-*`;
  - `streams` — автоподключение к группе потока на `student.enrolled` (`createChatInviteLink` или `approveChatJoinRequest`, реакция на событие через сторис, сообщение о зачислении не дублировать) — отрезано от трека `streams` вместе с мастером создания потока: [streams-group-wizard.md](./streams-group-wizard.md) (Нурболат, 2026-11-27);
  - `content-nav` и `pagination` старого механизма — в манифесты представлений (D-80); `MdText` и валидатор MarkdownV2 уходят со старым механизмом (тексты — `TextBuilder`);
  - долг, который гасят переходы: C-DEBT-41 (след явно), C-DEBT-53 (нагрузка списка монитора), D-DEBT-4, D-DEBT-5 ([debt/](../debt/README.md)); заместитель как актор сторис — первый потребитель D-DEBT-9, экран отказа с `reason: 'personal' | 'readOnly'`;
  - инварианты бота сохраняются (одно живое сообщение, кнопка валидна ⟺ штамп `seq`, проактив не трогает диалог, порядок на чат) — они в контракте пакета (D-UI-19, D-UI-43…54); кнопочный `invite` (ФР-6) в переводимом контроллере заменяется уведомлением со ссылкой (образец — `wishInvited`), `ProactiveSender.invite` целиком уходит с модулем задач (C-DEBT-45).
- **Решить в spec `streams`:** кнопка «💬 Отзывы» карточки потока (код — `PEER_REVIEW_CODES.scopeReviews` в `bridge/bridge.codes.ts`) и выход «К потоку» отзывов потока (`toStream`, строка `LEGACY_EXIT_CODES`) становятся переходами между модулями беседы (`to` и `leads`); код уходит из `bridge.codes.ts`, строка выхода — из `LEGACY_EXIT_CODES`.
- **Живые данные:** сессии бесед (`data/bot`) и снимки — проверка `dmg-data-keeper`, если трек их меняет.
