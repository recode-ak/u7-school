# Решения Ф5 · user
Тестов до → после: 61 → 52 (`CI=true bun test ./backend/user`; без Ф3-файла `infra/user.json-repo.test.ts` (26 `it`, не тронут): 35 → 26). `bun test ./backend/user ./platform/domain/src/user` — 81 pass, 0 fail. biome и `tsc -p backend/user` чисты.

Домен (`platform/domain/src/user/user/`) не менялся. Прод-код `backend/user` не менялся.

## Мутации
Прогон: `bun test ./platform/domain/src/user/user ./backend/user`; домен мутирован под `flock`, откат копией; `git status` после — только тесты.

| Буква | Мутация (файл: что) | Падает до (по тексту удалённых `it`) | Падает после |
|---|---|---|---|
| A | `user.ar.ts`: `addRole` без `if (this.hasRole(role)) return ok()` | backend: «роль уже есть…» (add-role), «повтор — ok…» (join) | домен `user.ar.test.ts`: «UserAr.addRole > роль уже есть — ok без изменений» |
| B | `user.ar.ts`: `removeRole` без подстановки `GUEST` | backend: «снятие последней роли оставляет GUEST», «единственная роль SUBSCRIBER снята…» | домен: «UserAr.removeRole > последняя роль снята — остаётся GUEST» |
| C | `user.ar.ts`: `create` пишет пустой `nick` | backend: «пустой ник не записывается» | домен: «UserAr.create > nick "" / "   " — не записывается» |
| D | `user.policy.ts`: `check: () => true` у обоих правил | — | домен: 2 «не админ — denied…»; backend: по одному «не-админ — ACCESS_DENIED» у add-role, remove-role, register-guest (проводка Policy) |
| E | `user.rules.ts`: `telegramIdFree` всегда ok | — | домен: «telegramId занят — USER_TELEGRAM_ID_TAKEN…»; backend: «telegramId занят…» (register-guest, `load` держателя) |
| S | `user.module.ts`: `registerGuest: ListUsersUc` | — | smoke `createUserModule > smoke: registerGuest…` (до правки тот же файл с 4 командами тоже падал) |

«До» — по утверждениям удалённых тестов (старые файлы не восстанавливал).

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `add-role-to-user.uc.test.ts`: «роль уже есть — ответ тот же, версия не растёт» | Б-1/Б-6 | идемпотентность `addRole` | `user.ar.test.ts`: «роль уже есть — ok без изменений» (A) |
| `add-role-to-user.uc.test.ts`: «пользователя нет — USER_NOT_FOUND с uuid» (админ) | Б-6 | `load`: нет сущности | слит с «пользователя нет и вызывает не-админ — USER_NOT_FOUND с uuid раньше Policy»: тот же отказ, добавлена проверка payload `uuid` |
| `remove-role-from-user.uc.test.ts`: «снятие последней роли оставляет GUEST» | Б-1 | fallback `GUEST` | `user.ar.test.ts`: «последняя роль снята — остаётся GUEST» (B) |
| `remove-role-from-user.uc.test.ts`: «роли нет — ответ тот же, версия не растёт» | Б-1/Б-6 | идемпотентность `removeRole` | `user.ar.test.ts`: «роли нет — ok без изменений» (мутацию «снимать всегда» ловит он же) |
| `register-guest.uc.test.ts`: «пустой ник не записывается» | Б-1 | `create` не пишет пустой `nick` | `user.ar.test.ts`: `it.each` «nick %j — не записывается» (C) |
| `join-community.uc.test.ts`: «прочие роли сохраняются» | Б-1/Б-6 | порядок и сохранность ролей при `addRole` | `user.ar.test.ts`: «добавляет роль…»; `user.community.ar.test.ts`: «school: гость получает SUBSCRIBER» |
| `join-community.uc.test.ts`: «повтор — ok, версия не растёт» | Б-1 | идемпотентность | `user.ar.test.ts`: «роль уже есть — ok без изменений» (A) |
| `leave-community.uc.test.ts`: «единственная роль SUBSCRIBER снята — остаётся GUEST» | Б-1 | fallback `GUEST` | `user.ar.test.ts`: «последняя роль снята — остаётся GUEST» (B) |
| `leave-community.uc.test.ts`: «SUBSCRIBER нет — ok, версия не растёт» | Б-1 | идемпотентность | `user.ar.test.ts`: «роли нет — ok без изменений» |
| `user.module.test.ts`: «getTelegramAddresses: UC над findByIds» ×2 | Б-5 | сценарии UC в тесте модуля на отдельном фейке | перенесены (не удалены) в новый `get-telegram-addresses.uc.test.ts` (там их не было — UC без теста) |
| `user.module.test.ts`: smoke «registerGuest → getUser → addRoleToUser → listUsers» | Б-5 | цепочка сценариев UC | сценарии — `*.uc.test.ts`, роли — Ar/Policy домена; остался один smoke одной команды |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `register-guest`, `get-user`, `get-user-by-telegram-id`: тесты отказа | убрана `expect(error.kind).toBe('conflict' / 'not_found')` | урок 7: `kind` — объявление `UserErrors` |
| `remove-role-from-user.uc.test.ts`: «пользователя нет — USER_NOT_FOUND раньше Policy (вызывает не-админ)» | имя → «пользователя нет — USER_NOT_FOUND с uuid» | порядок «load → Policy» держит `add-role` (Def: «порядок отказов legacy сохранён»), здесь остаётся `load` сущности; не-админ как субъект оставлен, чтобы тест не зависел от прав |
| `user.module.test.ts` | 4 команды → одна `registerGuest` через `dispatch`, проверка записи в `UserJsonRepo` по `findByTelegramId` | строка «Модуль» |
| Шапки-комментарии «Перенос `api/…`» (6 файлов) | убраны | следы переезда без информации |

## Новые
| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `user.module.test.ts`: «smoke: registerGuest доходит до json-репозитория» | Модуль | S (регистрация UC в карте); правка `UserJsonRepo`/сборки |
| `get-telegram-addresses.uc.test.ts`: «адреса как есть, в порядке входа, одним запросом», «нет профиля — пользователя нет в ответе, без ошибки» | UC | порядок/дедуп адресов, один запрос `findByIds`, пропуск отсутствующих (перенос из module-теста на фикстуру UC) |

## Новые якоря
| Тест | На кого ссылается |
|---|---|
| нет | `backend/user` в «Якорях» `summary.md` не упомянут; ссылки «где покрыто» ведут в домен (`user.ar.test.ts`, `user.policy.test.ts`, `user.rules.test.ts`), чужие шаги их не удаляют |

## Оставлено с обоснованием
- `add-role`, `remove-role`, `register-guest`: «не-админ — ACCESS_DENIED» — единственный denied на UC (проводка Policy, D); матрицу ролей держит домен (`user.policy.test.ts`, роль MENTOR; админ — «админ — allowed»).
- `get-users-by-ids`: «больше 100 — INPUT_VALIDATION» оставлен: порог 100 — значение Def (`maxLength`), в снимке `docs/state` его нет (проверено grep); это не разбор типа поля (Б-8), а лимит. Другие три теста — своя логика UC (пустой вход, дедуп/порядок, warn).
- `list-users`: «пустой вход — limit 20 и createdAt:desc» оставлен: значения умолчаний схемы входа (в снимке нет, в Def — только описание); проброс фильтра — своя логика UC.
- `get-user`, `get-user-by-telegram-id`: найден / не найден (payload) — свои ветки `load`.
- `join`/`leave`: «система: …роль, запись сохранена» (проводка `joinCommunity`/`leaveCommunity`) и «пользователя нет — USER_NOT_FOUND» — один сценарий и одна `load`-ветка на UC.

## Дыры, дубли вне границ, сомнения
- Дыр домена нет: матрица ролей и все ветки `Ar` для `user` есть в домене (мутации A–E).
- Дыра (малая): порог `maxLength 100` у `getUsersByIds` проверяется только значением 101; граница 100 (ok) не проверяется — не добавлял (бриф: новых тестов нет).
- Дубль вне границ: нет.
- Сомнение: `getUsersByIds`/`listUsers` — Def-значения (100, 20, `createdAt:desc`) остаются в тестах UC, пока снимок не показывает их; если `dmg-core` научится выводить default/limit в снимок, оба `it` — Б-7/Б-8.
- Эскалаций нет.
