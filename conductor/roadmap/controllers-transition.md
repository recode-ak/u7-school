# Вход для треков «Переход контроллеров на `dmg-ui`»

**Назначение:** порядок перехода оставшихся контроллеров бота после вехи `school` и что обязана учесть spec каждого. Контроллеры идут после треков сторис: образец — `school` на новой форме сторис ([итог](../archive/school-stories-form_20261121/summary.md)). Этап 3, п. 2 [roadmap.md](../roadmap.md). Образец — веха `school`: [ui/controller-to-dmg-ui.md](../architecture/ui/controller-to-dmg-ui.md) и итог трека `dmg-ui-school` (`summary.md`).

> Статус: **в работе** — переведены `courses`, `peer-review`, `streams`, `learning`; последним остаётся `mentor`. Один контроллер — один трек. Размеры — строки кода без тестов на 2026-11-18.

---

## 1. Порядок

| # | Контроллер | Строк | Что внутри | Почему здесь |
|---|---|---|---|---|
| 1 | `courses` | 1837 | каталог курсов, желание учиться (приглашение, подтверждение) | **переведён** — трек `courses-dmg-ui` (2026-11-27): модуль UI `courses`, мост-контроллер `course`, ссылки `/link` и `/start <код>` |
| 2 | `peer-review` | 1826 | кампании, приглашения, уведомления, «мои отзывы», «отзывы обо мне», отзывы по области | **переведён** — трек `peer-review-dmg-ui` (2026-11-27, [итог](../archive/peer-review-dmg-ui_20261127/summary.md), [spec](../archive/peer-review-dmg-ui_20261127/spec.md)): модуль UI `peer-review`, первый экран с вводом текста, мост-контроллер `peer-review`; «Отзывы мне» — в заготовку [my-profile.md](./my-profile.md) |
| 3 | `streams` | 2417 | каталог потоков, карточка потока, неактивность, группа студентов | **переведён** — трек `streams-dmg-ui` (2026-11-29, [итог](../archive/streams-dmg-ui_20261127/summary.md)): модуль UI `streams`, мост-контроллер `stream` (старые коды ведут на ближайший экран, ничего не исполняют), общий код фронта — `@u7-scl/fe-app`; старый `StreamsController` и `ViewStreamStory` удалены |
| 4 | `learning` | 1671 | хаб, дерево уроков, шаг, прогресс | **переведён** — трек `learning-dmg-ui` (2026-12-04, [spec](../archive/learning-dmg-ui_20261204/spec.md)): модуль UI `learning` (программа модуля для любого читателя и учёба студента), мост-контроллер `learning` (старые коды ведут на ближайший экран, ничего не исполняют), старый `LearningController`, `legacy-ui/content-nav` и `ui-spec.md` удалены |

Дальше по roadmap: форма по схеме (`dmg-core`) → `mentor` (2093) последним. `questionnaire` (1316) не переводится — его заменяет трек «анкета заново» ([questionnaire-redesign.md](./questionnaire-redesign.md)).

## 2. Что учесть в spec каждого

- **Мост** со старыми контроллерами — из вехи `school`, вход по адресу и выходы с данными — из `courses` ([итог](../archive/courses-dmg-ui_20261126/summary.md)), ввод текста — из `peer-review` ([итог](../archive/peer-review-dmg-ui_20261127/summary.md)); долг моста гасят переход последнего (`mentor`) и замена анкеты (выход «Продолжить анкету» ведёт в старую). Что добавляет переход и первый экран с вводом текста — [controller-to-dmg-ui.md](../architecture/ui/controller-to-dmg-ui.md) §2.
- **Автор UI — роль `dmg-ui-author`**: пилот на `courses` и `peer-review` пройден, роль годна ([agent-roles.md](../architecture/agent-roles.md) §4).
- **Пакет:** кнопка-ссылка (DEBT-UI-46), сведения о человеке в сигнале сообщества (DEBT-UI-47); группа студентов одна на школу (`streams`), тема потока, заявки и инвайт-ссылка — трек `streams-group-wizard` ([spec](../archive/streams-group-wizard_20261202/spec.md), DEBT-UI-25, 27, 28, 46). Группы сообщества и студентов в `.env.development` разведены.
- **Общий код, не UI:** список строк студентов — `controllers/shared/student-rows.ts`, его читает только `controllers/mentor/stories/monitor.ts`; тип `StreamDispatch` — отдельный `core/stream-dispatch.types.ts`, его читают `shared/student-rows.ts` и `mentor/stories/monitor.ts`. `learning/shared.ts` был одним из его потребителей и удалён вместе с контроллером (трек `learning`).
- **`ui-spec.md`** контроллера удаляется в его треке, как в `school` и `streams`: правда — примеры экранов и snapshot-тесты (D-80).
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
  - `streams` — вступление в группу студентов школы на `student.enrolled` (кнопка-ссылка «Войти в группу», заявку бот одобряет сам, сообщение о зачислении не дублировать) — отрезано от трека `streams` вместе с мастером создания потока: трек `streams-group-wizard` ([spec](../archive/streams-group-wizard_20261202/spec.md), Нурболат, 2026-11-27…28);
  - `content-nav` старого механизма удалён вместе с контроллером `learning` (после его переноса у кода не осталось потребителей); `pagination` — в манифесты представлений (D-80); `MdText` и валидатор MarkdownV2 уходят со старым механизмом (тексты — `TextBuilder`);
  - долг, который гасят переходы: C-DEBT-41 (след явно), C-DEBT-53 (нагрузка списка монитора), D-DEBT-4, D-DEBT-5 ([debt/](../debt/README.md)); заместитель как актор сторис — первый потребитель D-DEBT-9, экран отказа с `reason: 'personal' | 'readOnly'`;
  - инварианты бота сохраняются (одно живое сообщение, кнопка валидна ⟺ штамп `seq`, проактив не трогает диалог, порядок на чат) — они в контракте пакета (D-UI-19, D-UI-43…54); кнопочный `invite` (ФР-6) в переводимом контроллере заменяется уведомлением со ссылкой (образец — `wishInvited`), `ProactiveSender.invite` целиком уходит с модулем задач (C-DEBT-45).
- **Живые данные:** сессии бесед (`data/bot`) и снимки — проверка `dmg-data-keeper`, если трек их меняет (`streams`: совместимо, миграции нет).
