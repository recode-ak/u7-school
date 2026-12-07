# Ф7 «Документы и итог» — бриф

Режим — «По образцу» (plan.md). Постановка — оркестратор (Opus), 2026-12-07. Входы — [бриф Ф5](./f5-legacy-removal.md) (решения 11, 13), «Хвосты для Ф7» [summary.md](../summary.md).

## 1. Выпуск `dmg-ui` 0.21.0 — снятие порта выхода беседы (DEBT-UI-45)

Репо — `~/dev/tools/dmg/dmg-ui`, ветка `main`, от `v0.20.0` (`d4b0a03`). Порядок — [platform-edit.md](../../../architecture/platform-edit.md).

**Почему.** Триггер DEBT-UI-45 сработал: в u7-school переведён последний экран прежнего механизма (Ф5 трека снял мост), второго потребителя порта нет (`grep ConversationExit|exits` в u7-school по `ConversationsSpec` пуст).

**Границы (только эти файлы и строки).**

- Удалить `packages/chat-ui/src/conversation/exit-handoff.ts` и `conversation-exit.test.ts` (тесты порта; поведение выхода без порта — в `conversation-outcomes.test.ts`, проверить, что «выход сторис без приёмника → цель исхода» там покрыт, иначе перенести один тест).
- `conversation.types.ts`: удалить `ConversationExit`, `ConversationExits`, поле `exits` у `ConversationsSpec` и `ConversationSpec`.
- `index.ts`: снять экспорт `ConversationExit`, `ConversationExits`.
- `conversation.ts`, `conversations.ts`: не передавать `exits`/`handoff`.
- `conversation-outcomes.ts`: поле `handoff` у частей удалить; ветка `exited` — только по цели исхода (то, что сейчас идёт в `else`).
- Тесты: строки с `exits` порта в `conversation-{outcomes,help,links,path}.test.ts`, `conversations.test.ts` (тест на `:1796`), `acceptance/support/acceptance-world.ts` (опция `exits`), `acceptance/channels-story.test.ts:2049` — удалить сценарии порта; сценарии без порта не трогать. Не путать с `ScreenDef.exits` / `.exits.<имя>` экранов — это другое, не трогать.
- Документы: `docs/guides/messenger-package.md` (строки про `exits`/приёмник выхода), `docs/guides/channel-package.md` и `story-screen-notification.md` — если упоминают приёмник беседы; D-UI-90 — в конце строка «*Заменено D-UI-153.*»; упоминания приёмника в D-UI-54, D-UI-96 (абзац «Беседа») не переписывать — это история; новое решение **D-UI-153** «Порт выхода беседы снят» (контекст: DEBT-UI-45, триггер; *Что сломано в 0.21.0:* `ConversationsSpec.exits`, `ConversationExit`, `ConversationExits` удалены; *Почему*; *Переиграть:* второй потребитель — вернуть порт по D-UI-90). `debt.md`: запись DEBT-UI-45 удалить; DEBT-UI-18 — триггер «первый замеченный дубль действия» (подключение мессенджера к проекту уже было — u7-school), в «Суть» — заметка: у потребителя с отсевом повтора запросов платформы (`FileReplayStore` `dmg-core`) отсев беседе не помогает, пока `requestId` следа случайный.
- `llms.txt` / оглавления — если ссылаются на удалённое.
- `package.json` — `version` `0.21.0` (и у пакетов `packages/*`, если там своя версия — сверить с коммитом `d4b0a03`).

**Критерии.** `bun run check` и `bun run smoke` зелёные; `grep -rnE "ConversationExit|ExitHandoff|exit-handoff|handoff" packages acceptance` пуст; коммит в репо пакета и тег `v0.21.0` — оркестратор; push — вопрос Нурболату без таймаута.

**В u7-school.** `#v0.21.0` во всех `package.json` (`git grep -l '"dmg-ui": "git+ssh'`), `bun install`, `bun run dmg:sync`, `bun run agents:sync`, `bun run check`; коммит с тегом и SHA пакета. До push пакета тег недоступен с GitHub — подъём у потребителя ждёт ответа.

## 2. T-DEBT-15 — «в план или в долг»

Нурболат — A (`q_5cf7wg0en0`): кандидат трека «Аудит тестов» (`[?]` в `tracks.md`, заготовка `roadmap/test-audit.md`); в T-DEBT-15 — «Погашает» на кандидата.

## 3. `runners/u7-bot/src/shared/markdown.ts` — только живое (хвост Ф5)

После снятия старого UI у `markdown.ts` один читатель — `scripts/distribute-lesson.ts` (`safeConvert`). `md`, `mdRaw`, `mdConcat`, `mdJoin`, `MdText`, `escapeMarkdown` (если не нужен `safeConvert`) — мёртвые.

- Удалить из `markdown.ts` мёртвые экспорты и их тесты в `markdown.test.ts`; `safeConvert` и всё, что ему нужно, — без изменения поведения.
- `markdown-validator.ts` остаётся оракулом тестов `safeConvert` (`markdown.test.ts`); тесты самого валидатора (`markdown-validator.test.ts`) — сохранить, только если без них оракул не доверен; иначе сократить до ядра (TST-08: «что защищал → почему не нужно» в отчёте).
- Шапки файлов — без упоминаний старого UI и `MdText`-контракта.
- Не трогать: `scripts/*scanner*` (строки-примеры там — входы тестов правил), `scripts/distribute-lesson.ts` (кроме импорта, если имя меняется — не меняется).
- Критерии: `grep -rnE "\bmd\(|mdRaw|mdConcat|mdJoin|MdText" runners/u7-bot/src` пуст; `bun run scripts/agent-gate.ts` зелёный.

## Решения

## Отчёты
