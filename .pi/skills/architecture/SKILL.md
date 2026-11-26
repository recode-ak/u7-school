---
name: architecture
description: ЗАГРУЖАТЬ ПЕРВЫМ при создании или редактировании ЛЮБЫХ методов, классов, объектов, модулей или слоёв. Маршрут: режим (UI, DMG) → скил пакета (dmg-architecture, dmg-ui) и листы проекта conductor/architecture/ — где разместить логику, как назвать, какие правила проверить.
---

# Архитектура u7-school: куда идти по задаче

Скил — маршрут: знания в нём нет. Платформа — скилы пакетов; проект — оглавление `conductor/architecture/index.md`.

## 1. Определи режим

| Ситуация | Режим | Читай |
|---|---|---|
| Модуль домена или прикладного слоя (существующий или новый) | **DMG** | скил `dmg-architecture`, затем §2 |
| UI на `dmg-ui`: описание, код, канал фронт-модуля, оболочка раннера, мост | **UI** | скил `dmg-ui`; фронт проекта — `conductor/architecture/frontend.md`; новый фронт-модуль — `conductor/architecture/naming.md`, «Фронт» |
| Старый механизм бота (`runners/u7-bot/src/legacy-ui`) — до перехода контроллера | **UI (старый)** | `conductor/architecture/ui/bot-architecture.md`; новые экраны здесь не пишутся |

## 2. Привязка к монорепо

- Где какой пакет — `conductor/architecture/layout.md`; как правила с ID ложатся на пакеты — `conductor/architecture/rules.md`.
- Генератор и раскладка `.dmg/config.json` — `conductor/architecture/naming.md`.
- Эталон проекта и образцы — `conductor/architecture/agents.md` § 6.

## 3. Перед завершением

- Применимые ID — из скила пакета режима.
- `bun run check` зелёный (TDD).

## 4. Стоп-сигналы

Когда остановиться и спросить Нурболата — общий блок ролей `dmg-core` (`.agents-core/dmg-core-common.md`, «Остановись и верни эскалацию») и `conductor/architecture/agents.md` § 7.
