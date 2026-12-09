# Решения Ф5 · stream (группы: group-participant, group-review, group-setup, enrollment-attempt, stream-numerator, topics, deterministic-id) + smoke модуля

Тестов до → после: 134 → 117 в границах суждения (−17), плюс smoke `stream.module.test.ts` +3 → 120
(`CI=true bun test ./backend/stream/src/{group-participant,group-review,group-setup,enrollment-attempt,stream-numerator,topics,deterministic-id.test.ts,stream.module.test.ts}`: 120 pass, 0 fail).
Весь `./backend/stream ./platform/domain/src/stream` — 1282 pass, 0 fail. `tsc --noEmit -p backend/stream` и `-p runners/u7-bot` — без ошибок; biome — чисто.
По признакам (−17): Б-6 — 7 (строки `it.each` leave/approve/decline/exclude, строка `by=basis`, `deterministic-id` дубль, `participant-id` «не совпадает»); Б-1 — 4 (слитые пары `ACCESS_DENIED` в approve/decline/exclude/get-join-request); Б-9 «ничего не пишется» — 3; Б-12 пустой список — 2; Б-7 `allowAll` — 1. Переписано форм — 8; убрано 4 строки литерала Def (`kind`, урок 7).

## Мутации
| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| A | `group-participant.ar.ts`: `noteLeft` снимает вход, только если не исключён | — (строка UC `EXCLUDED` + Ar) | домен `GroupParticipantAr.noteLeft > вышел из группы (исключён)` (+ `noteJoined > основание появилось у исключённого`); UC-строка `LISTED` зелёная — ей это не нужно |
| B | `ar.approve`: принимает `approved` (отклоняет только `declined`) | домен `approve > заявка уже одобрена` + UC `заявка уже решена` | домен `approve > заявка уже одобрена` |
| E | `ar.decline`: принимает `approved` | домен `decline > заявка уже одобрена` + UC | домен `decline > заявка уже одобрена` + UC `decline … заявка уже решена` (оставлена строка `approved`) |
| C | `ar.exclude`: исключённый не `NOT_OUTSIDER` | домен `exclude > уже исключён` + UC (строка «уже исключён») | домен + UC `exclude … уже исключён` (оставлена) |
| D | `ar.exclude`: «входа нет» не `NOT_OUTSIDER` | домен `exclude > входа в обход не было`, `входа нет и основание есть` + UC-строка «входа нет» | домен (две строки) |
| F | `deterministic-id.ts`: seed подменён константой | `DeterministicId > алгоритм закреплён` + `> тот же seed…` | `алгоритм закреплён` |
| G | `group-participant-id.ts`: `of => userId` / seed без школы | три строки id | `GroupParticipantId > другая школа — другой id` |
| M1–M4 | `stream.module.ts`: убрать `listStreams` / `createStreamTopic` ER / `removeStreamTopics` Job / подменить `streams` на фейк | smoke не было | M1 → `dispatch` (OPERATION_NOT_FOUND); M2 → `subscribe`; M3 → `runJob`; M4 (репозиторий — фейк вместо json) → все три |

Все мутации: одной командой, откат копией, `git diff --stat` по прод-файлам после — пусто.

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `accept-outsider-leave.uc.test.ts`: `it.each` строка «исключён» (оставлена «в списке») | Б-6 | `noteLeft` снимает вход у исключённого | `group-participant.ar.test.ts`: `noteLeft > вышел из группы (исключён)` (A) |
| `approve-join-request.uc.test.ts`: `it.each` строка «уже одобрена» (оставлена «отклонена») | Б-6/Б-21 | `REQUEST_NOT_PENDING` при одобренной | `ar.test`: `approve > заявка уже одобрена…` (B) |
| `decline-join-request.uc.test.ts`: `it.each` строка «уже отклонена» (оставлена «одобрена») | Б-6/Б-21 | то же для `decline` | `ar.test`: `decline > заявка уже отклонена…` (строка того же `it.each`; мутация «decline принимает declined» ловит домен) |
| `exclude-outsider.uc.test.ts`: `it.each` строка «входа в обход нет» (оставлена «уже исключён») | Б-6 | `NOT_OUTSIDER` при отсутствии входа | `ar.test`: `exclude > входа в обход не было…` (D) |
| `approve/decline/exclude/get-group-join-request.uc.test.ts`: «ментор — ACCESS_DENIED, ничего не записано» (4 шт.) слито с «ментор и несуществующий участник — ACCESS_DENIED» в один `it` (две проверки) | Б-1 (одна проводка Policy) | проводка `canDecide` + «Policy раньше `NOT_FOUND`» | остаётся в том же файле: один `it` с обоими вызовами; матрица ролей — `group-participant.policy.test.ts` (`canDecide`: организатор/админ allowed, ментор denied) |
| `get-group-join-request.uc.test.ts`: строка `it.each` «одобрена по основанию» | Б-6 | маппинг `status` | строка «одобрена организатором» → `approved`; UC читает `request.status`, не `by` |
| `get-group-invite.uc.test.ts`: «читает и ничего не пишет» | Б-9 («событий нет» отдельным `it`) | отсутствие записей | UC без `uow.register` (query); остальные `it` проверяют ответ |
| `get-group-join-request.uc.test.ts`: «читает, не пишет» | Б-9 | то же | то же |
| `list-group-outsiders.uc.test.ts`: «читает, не пишет» | Б-9 | то же | то же |
| `list-group-outsiders.uc.test.ts`: «участников со входом в обход нет — пустой список» | Б-12 | `[]` на пустом входе | ветка не своя: `GroupOutsidersDqs` (`group-outsiders.dqs.test.ts`) |
| `list-school-organizers.uc.test.ts`: «организаторов нет — пустой список» | Б-12 | `map` по пустому | не нужно: однострочный `map` |
| `get-next-stream-number.uc.test.ts`: «отвечает и тому, кто не ментор школы» (allowAll) | Б-7 | политика `allowAll` | снимок `docs/state/open-school/stream/getNextStreamNumber.md`: `policy: без ограничений`, `callers: user` |
| `deterministic-id.test.ts`: «тот же seed — тот же id, другой — другой» | Б-6 | детерминизм/зависимость от seed | `алгоритм закреплён` — закреплённые значения для двух seed (F) |
| `group-participant-id.test.ts`: «id не совпадает с id пользователя» | Б-6 | `of` не возвращает `userId` | «другая школа — другой id» (G) |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `accept-outsider-leave`: `it.each` 2 строки | один `it` (`LISTED`) | см. выше |
| `approve-join-request` / `decline-join-request` / `exclude-outsider`: `it.each` | один `it` «ошибка Ar … , запись не пишется» | одна ошибка Ar на метод (Б-21) |
| `approve/decline/exclude/get-group-join-request`: два `ACCESS_DENIED` | один `it` | см. выше |
| `exclude-outsider` (HAS_BASIS), `approve-join-request` (NOT_FOUND), `get-group-join-request` (NOT_FOUND), `get-enrollment-attempts` (STREAM_NOT_FOUND) | убрана строка `expect(error.kind)` | литерал Def (урок 7); код ошибки и `payload` остались |
| `get-group-invite.uc.test.ts`, `get-next-stream-number.uc.test.ts` | убраны неиспользуемые импорты и хвост комментария «что ничего не пишется» | биом, актуальность комментария |

Оставлены без правок (решение по каждому: «своя ответственность UC/Job/сборки», мутация роняет только их):
- `group-facts.collector.test.ts` (9, якорь «admittedByOrganizer: %s → %s»), `group-facts.wiring.test.ts` (1 `test.each` ×6 — проводка сборщика во все UC);
- `accept-group-join` (6), `request-group-join` (6): чтение записей/ролей вызывающего, создание участника, «unchanged → не пишем», перезапись существующего;
- `list-group-reactions` (`it.each hit/miss` + «нет участника») — **оставлены вопреки разметке «слить»**: предикаты `isJoinApproved/isJoinDeclined/isExcluded` Ar в домене не покрыты (см. «Дыры»), строки `miss` — единственный страж `=== 'approved'/'declined'`, `excludedAt !== undefined`;
- `get-group-join-request`: `it.each` статусов (теперь 3 строки), «момент подачи — из заявки» (единственный страж `requestedAt` vs `decidedAt`: в фикстурах строк они равны), «участника нет / нет заявки» (две ветки `||`, разные мутации — разметка «слить в 1» отклонена);
- `list-group-outsiders` (2 + denied), `get-enrollment-attempts` (6), `get-next-stream-number` (3), `exclude-outsider` (кроме слитых: 6), `approve/decline` (3 каждый);
- `request-group-review.job.test.ts` (7, якорь «повторный прогон в тот же день и до срока пуст»);
- `check-student-group.job.test.ts` (4): `it.each` «порт не привязан / мессенджер недоступен» — **оставлен, не Б-9**: строка «не привязан» — единственная проверка `GroupSetupSlot` до привязки (своего теста у слота нет), строка «недоступен» — своя ветка Job `err → пустой прогон`; мутации разные (слот возвращает `ok([])` / Job пишет запись при `err`);
- `stream-topics.slot.test.ts` (3): «повторная привязка — исключение» — свой код слота (`throw`), мутация «убрать throw» роняет только его;
- `*-id.test.ts` (группа-review, numerator, attempt, participant): `enrollment-attempt-id.test.ts` — якорь, не тронут; в остальных «другая школа», «uuid настоящий» (регэксп/схема) ловят мутацию «`of` возвращает сырой seed», которой нет в `deterministic-id.test.ts`;
- `deterministic-id.test.ts`: «алгоритм закреплён» остаётся.

## Новые
| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `backend/stream/src/stream.module.test.ts`: `dispatch: listStreams ментором читает потоки с диска` | Модуль | M1 (UC не в карте), M4 (репозиторий не настоящий) |
| `…`: `subscribe: stream.created на шине — тема создана, ссылка записана в поток на диске` | Модуль | M2 (ER не подписан), M4 |
| `…`: `runJob: тема, чей срок наступил, удалена — факт записан в поток на диске` | Модуль | M3 (Job не в карте), M4 |

Репозитории — настоящие `*JsonRepo` во временном каталоге (`useTempDir`), чтение с диска — новым экземпляром; порт тем — `StreamTopicsFake` под `StreamTopicsSlot` (за портом бот). Старый `runners/u7-bot/tests/mentor/mentor.integration.test.ts` и пустой каталог `tests/mentor` удалены (в каталоге был только он); `grep -rn "tests/mentor"` — остались только упоминания в плане/спеке/стратегии/`roadmap/debt/tests.md` (T-DEBT-25 — закрыть оркестратору). Что держал старый тест (ментор видит потоки четырёх статусов) — по статусам не воспроизводится: фильтр `findAll` проверяется контрактом `RepoContract` (Ф3) и тестом UC `list-streams`; smoke проверяет проводку.

## Новые якоря (тесты, названные в «где покрыто»)
| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `platform/domain/src/stream/group-participant/group-participant.ar.test.ts`: `noteLeft > вышел из группы (исключён)…` | `accept-outsider-leave.uc.test.ts` (строка «исключён») |
| `…group-participant.ar.test.ts`: `approve`/`decline`/`exclude` `it.each` статусов `…_NOT_PENDING` / `…_NOT_OUTSIDER` | `approve/decline/exclude-outsider.uc.test.ts` |
| `platform/domain/src/stream/group-participant/group-participant.policy.test.ts`: `canDecide` | четыре слитых `ACCESS_DENIED` |
| `backend/stream/src/deterministic-id.test.ts`: `алгоритм закреплён…` | удалённый детерминизм-тест |

## Дыры, дубли вне границ, сомнения
- **Дыра домена:** предикаты `GroupParticipantAr.isJoinApproved / isJoinDeclined / isExcluded / isOutsider / isAdmittedByOrganizer` не имеют `it` в `group-participant.ar.test.ts` (grep пуст); их держат только `list-group-reactions.uc.test.ts` (строки `miss`) и сборщик. Кандидат в долг: тест Ar на предикаты, затем в UC можно слить `miss` до одной строки (Б-2 — предикат с одним потребителем-семейством).
- **Дыра:** `GroupSetupSlot` — нет теста привязки: `bind` passthrough и повторная привязка → исключение (есть только «не привязан» в `check-student-group.job.test.ts`); у `StreamTopicsSlot` оба есть.
- **Дыра (smoke):** `GroupSetupSlot` и `StreamTopicsSlot` в smoke — слот; бот-адаптер за портом, проверяется в `runners/` и e2e Ф8.
- Побочное: `bunx biome check --write backend/stream/src` без пути переформатировал чужие файлы соседних шагов (`stream/uc/*.test.ts`) — правок содержимого не вносил, но diff по ним мог измениться от форматера; в следующий раз путь точечный.
- **Сомнение (соседи):** ссылок на `it` шагов `student/` и `stream/` нет — ни одна строка «где покрыто» не ссылается на их тесты (`student.policy.test` не использовалась). `request-group-join`/`accept-group-join` тоже стоят на `GroupAdmissionDcs` домена, а не на соседей.
- **Сомнение:** `T-DEBT-25` в `roadmap/debt/tests.md:36` и пункт плана Ф8 «tests/mentor» закрыты этим шагом — оркестратору отметить (я `conductor/`/долг не правил).
- Дубль вне границ: нет.
- Мёртвых экспортов (Б-13) не найдено, прод-код не менялся (`git diff` по прод-файлам пуст).
