---
name: architecture
description: ЗАГРУЖАТЬ ПЕРВЫМ при создании или редактировании ЛЮБЫХ методов, классов, объектов, модулей или слоёв. Определяет режим (UI, DMG), где размещать логику, как называть файлы и объекты, какие правила (ID из rules.md) проверить. Вход в conductor/architecture/ и документацию dmg-core.
---

# Архитектура u7-school: как работать с кодом

Документация платформы DMG — пакет `dmg-core` (`node_modules/dmg-core/docs/`, вход — `index.md`). Проектные документы — `conductor/architecture/` (вход — `index.md`): переход, UI, процесс агентов, решения проекта. Скилл — маршрутизатор: не дублирует документы, а говорит, что прочитать.

## 1. Определи режим

| Ситуация | Режим | Читай |
|---|---|---|
| Модуль домена (существующий или новый) | **DMG** | скил `dmg-architecture`, затем §2 ниже |
| UI на `dmg-ui` (набор UI `ui/<приложение>`, канал `runners/<r>/src/ui/`, мост `src/bridge/`) | **UI** | `node_modules/dmg-ui/llms.txt` (вход: модель, гайды, правила `UI`/`CH`/`TG`/`NM`); имена и раскладка файлов — `node_modules/dmg-ui/docs/reference/naming.md`, `NM-01` — тест, не `arch:check`; пакет и импорты — D-OS-1 в `conductor/architecture/decisions.md`; эталон — UI-модуль `school` (`ui/open-school`, `runners/u7-bot/src/ui/bot/`); роль — `dmg-ui-author` |
| Старый механизм бота (`runners/u7-bot/src/legacy-ui`: stories, controllers) — до перехода контроллера | **UI (старый)** | `conductor/architecture/ui/bot-architecture.md`, `ui/bot-ui-story.md`, `ui/bot-controller.md`, `ui/bot-test.md`; новые экраны здесь не пишутся |

## 2. DMG в этом проекте

Скил `dmg-architecture` ведёт по документации пакета; здесь — привязка к монорепо:

- Раскладка: домен — `platform/domain/src/<m>` (`@u7-scl/domain/<m>`, контракт — `@u7-scl/domain/<m>/contract`), прикладной слой — `backend/<m>/src` (`@u7-scl/be-<m>`), сборка — `@u7-scl/assembly` (`runners/assembly`), входные адаптеры — остальные `runners/*` (вызов операций — `appApi`). Как правила ложатся на пакеты — `conductor/architecture/rules.md`.
- Генератор — `bun run gen …` = `dmg-core gen …` пакета (`naming.md` §5 пакета `dmg-core`); раскладка проекта — `conductor/architecture/naming.md`.
- Образцы: учебный модуль пакета (гайды `node_modules/dmg-core/docs/guides/`) и эталон проекта — модуль `wish` (межмодульный побочный эффект).

## 3. Проверь перед завершением

- Применимые ID из `node_modules/dmg-core/docs/reference/rules.md`.
- `bun run check` (включает `arch:check`, `agents:check`) — зелёный. TDD.

## 4. Стоп-сигналы

Остановись и спроси Нурболата, если:
- правило противоречит задаче или другому правилу;
- нужно изменить чужой модуль или контракт, от которого зависят другие;
- нужно нарушить `dependsOn` (новая связь модулей) — это решение уровня `decisions.md`;
- вызов фасада меняет чужой модуль — место выбирает Нурболат по каждому случаю (D-41, `conductor/architecture/decisions.md`);
- нужно любое действие с `data/`.
