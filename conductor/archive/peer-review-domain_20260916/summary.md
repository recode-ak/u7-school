# Summary: Домен и API отзывов (peer-review) — трек поглощён

> Трек закрыт 2026-09-18 решением владельца: после сессии стратегического
> проектирования дизайн кампаний изменён (концепция v4 — кампания как окно
> судьбы студента). Работа продолжена в треке
> [peer-review-campaign_20260918](../peer-review-campaign_20260918/spec.md):
> незавершённые фазы 4–6 выполняются там, выполненное — ниже.

## Цель трека

Доменная основа системы отзывов: событие `stream.completed`, инвариант
терминальности завершения потока, агрегаты ReviewCampaign/Review, политика
адресации, фабрика кампаний, UC, ER, json-репо, фасад.

## Выполнено (остаётся в силе)

- **Фаза 1 (зона stream)** — событие `stream.completed` в `StreamAr.complete()`
  + публикация в `CompleteStreamUc`; инвариант терминальности в
  `StreamDs.completeStream()` через read-API `StudentAr.isTerminal()`;
  баг-фикс: `enrolled` блокирует завершение потока. Принято владельцем (UMV).
- **Фаза 2 (ФР-10, вычистка статусов)** — read-API `StudentAr`
  (`isInProgress`, `isEnrolled`, `isPassed`), миграция домена/api/ui зоны
  stream на признаки, grep-контроль, пример в `domain-boundaries.md` §3.
  Принято владельцем (UMV).
- **Фаза 3 (домен peer-review)** — схемы `ReviewCampaign`/`Review`/участников,
  `ReviewCampaignAr` (окно жизни, `ensureLive`), `ReviewCampaignFactory`,
  `ReviewAr` (снапшоты, перезапись), `ReviewPolicy`. Код остаётся, но
  переделывается треком-преемником: `subjectId`, контекст `stream_ended`,
  4-я проекция `in_progress`, адресация ментора «только субъект».
- **Фаза 4 (частично)** — `PeerReviewApiModuleMeta`/резолвер (остаются),
  `create-campaign-uc` и `stream-completed-er` — **удаляются**
  треком-преемником (заменены мультисобытийным ER `create-student-campaign-er`
  на `student.completed`/`student.abandoned`). Json-репо не начинались.

## Отклонения

- UMV фаз 3–4 не проводился — трек закрыт до завершения.
- Причина: решения сессии 2026-09-18 (концепция v4) делают групповую кампанию
  по `stream.completed` устаревшей; см. спеку трека-преемника.

## Изменённые файлы

- `packages/stream/src/domain/**` — событие потока, DS терминальности, read-API студента
- `packages/stream/src/api/**` — UC завершения/активации, выбор записи студента
- `packages/peer-review/src/**` — домен кампании/отзыва, фабрика, политика, модуль, UC, ER
- `apps/u7-bot/src/**` — сторис на read-API студента
- `conductor/code_styleguides/domain-boundaries.md` — пример §3
