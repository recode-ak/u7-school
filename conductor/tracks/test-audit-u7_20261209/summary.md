# Итог трека `test-audit-u7_20261209` (ведётся по ходу)

## Базовая линия (2026-12-09, ветка `test-audit-u7` от `47d0354`)

`CI=true bun test`: **7118 тестов, 558 файлов, 0 fail, 379 снимков, 14974 `expect()`; 57,2 с.**

Время шагов `bun run check` (последовательно, машина разработчика):

| Шаг | с |
|---|---|
| `dmg:check` | 0,06 |
| `agents:check` | 0,03 |
| `docs:check` | 0,29 |
| `docs:links` | 0,05 |
| `docs:gen --check` | 0,39 |
| `lint` (biome) | 2,3 |
| `tslint` (`tsc --noEmit`) | 4,3 |
| `arch:check` | 0,92 |
| `gen:e2e` | 3,1 |
| `bun test` | 57,2 |
| **итого** | ≈ 68,7 |

Из 57 с тестов 51 с — `runners/u7-bot` (e2e на `BotWorld`).

## Модули: фаза аудита, тестов до → после

Число тестов — `CI=true bun test ./<модуль>` на базовой линии.

| Модуль | Фаза | Файлов | Тестов до | Время, с | Тестов после |
|---|---|---|---|---|---|
| `platform/domain` | 4 | 125 | 2078 | 0,43 | |
| `platform/kernel` | 4 | 2 | 49 | 0,13 | |
| `backend/stream` | 5 | 78 | 754 | 0,50 | |
| `backend/course` | 5 | 21 | 186 | 0,22 | |
| `backend/user` | 5 | 11 | 69 | 0,16 | |
| `backend/peer-review` | 5 | 13 | 92 | 0,19 | |
| `backend/questionnaire` | 5 | 16 | 91 | 0,21 | |
| `backend/wish` | 5 | 11 | 100 | 0,21 | |
| `backend/dossier` | 5 | 1 | 1 | 0,12 | |
| `frontend/streams` | 6 | 75 | 829 | 0,70 | |
| `frontend/learning` | 6 | 24 | 518 | 0,58 | |
| `frontend/app` | 6 | 11 | 123 | 0,16 | |
| `frontend/courses` | 6 | 12 | 84 | 0,35 | |
| `frontend/home` | 6 | 2 | 20 | 0,27 | |
| `frontend/mentoring` | 6 | 7 | 163 | 0,35 | |
| `frontend/peer-review` | 6 | 8 | 116 | 0,33 | |
| `frontend/questionnaire` | 6 | 8 | 129 | 0,34 | |
| `frontend/school` | 6 | 4 | 35 | 0,27 | |
| `runners/assembly` | 7 | 16 | 132 | 1,52 | |
| `scripts/` | 7 | 27 | 318 | 2,94 | |
| `authoring/w3school` | 7 | 6 | 16 | 0,33 | |
| `runners/u7-bot` | 8 | 80 | 1215 | 51,04 | |
| **итого** | | **558** | **7118** | | |

Json-репозитории `backend/*/src/infra/*.json-repo.test.ts` и `sync-stream-content.uc.test.ts` — сначала Ф3 (набор `VersionedRepository`), затем аудит своего модуля.

## Удалённые и слитые тесты

«что защищал → где покрыто (файл и `it`) / почему не нужно» — по фазам.

## Пилот ролей

Шаг → модель, усилие → итог; эскалации и смены усилия.

## Якоря

Тесты, названные в «где покрыто»: последующие фазы их не удаляют без переноса ссылки (`test-strategy.md` § 6.2 п. 7).

| Тест (файл: `it`) | Кто ссылается (фаза, строка удаления) |
|---|---|
