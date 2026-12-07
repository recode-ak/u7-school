# Нумерация ID — правила

**Назначение:** как нумеруются серийные ID (решения, долг, правила) в u7-school, `dmg-core`, `dmg-ui` и родственном polis (`~/dev/kalki/polis`) и где ведётся каждая серия. Эта таблица — общая для семьи репо; у polis — копия правил и свои серии (`conductor/process/numbering.md`).

---

## 1. Ключевые правила

На серийные ID ссылаются из всех репо семьи, поэтому по префиксу должно быть видно, чей это ID.

- **У префикса один репо-владелец.** Голый префикс остаётся за первым владельцем. Серия нового репо получает суффикс репо: `-UI` — `dmg-ui`, `-OS` — u7-school (Open School), `-PL` — polis, например `D-UI-1`, `GR-UI-01`. Новую серию сначала вписать в таблицу ниже. Исключение — префикс долга кода, который читают `DebtChecker` и `ArchApp.debt` `dmg-core`: только `DEBT` или `<буква>-DEBT`, суффикс репо к нему не добавляется: у u7-school и polis свои реестры `C-DEBT`/`T-DEBT`/`D-DEBT`, ссылка на чужую запись — с именем репо.
- **Следующий номер.** Если в шапке реестра есть строка «Последний выданный ID», номер берётся от неё: закрытые записи удаляются, и максимум в файле может врать. Эта строка правится в том же коммите. Без такой строки — максимум в файле + 1.
- **D-01…D-101** — общий архив u7-school и `dmg-core`. До 2026-11-16 нумерация была сквозной, номера не пересекаются. Искать в обоих `decisions.md`, не перенумеровывать.
- **Локальные номера** (ФР-N в spec, С-N/Т-N в брифе, вопросы плана) действуют только внутри своего документа. В таблицу не входят, в коде пакетов не упоминаются.

## 2. Серии

| Префикс | Репо | Реестр |
|---|---|---|
| `D-NN` (с D-102) | dmg-core | `node_modules/dmg-core/docs/decisions.md` |
| `ARC`, `DOM`, `MAN`, `ERR`, `API`, `CODE`, `TST` (`-NN`) | dmg-core | `node_modules/dmg-core/docs/reference/rules.md` |
| `DEBT-<n>` | dmg-core | `debt.md` |
| `GR-NN` (сценарии роста) | dmg-core | `node_modules/dmg-core/docs/concepts/layers.md`, раздел «Сценарии роста» (D-109); у поставщиков — с суффиксом репо (`GR-UI-NN`) |
| `D-OS-<n>` | u7-school | [decisions.md](../docs/decisions.md) |
| `C-DEBT-<n>`, `T-DEBT-<n>`, `D-DEBT-<n>` | u7-school | [roadmap/debt/](../roadmap/debt/README.md) |
| `D-UI-<n>` | dmg-ui | `node_modules/dmg-ui/docs/decisions.md` |
| `GR-UI-NN` (сценарии роста фронта) | dmg-ui | `node_modules/dmg-ui/docs/concepts/frontend-layers.md`, раздел «Сценарии роста» (D-UI-116) |
| `UI-NN`, `PG-NN`, `CH-NN`, `TG-NN`, `NM-NN` | dmg-ui | `node_modules/dmg-ui/docs/reference/rules.md` (`PG` — правила страничного канала `web-ui`, `CH` — общей части мессенджеров, `TG` — Telegram, `NM` — имена файлов UI, тестовая проверка потребителя `UiFileNames`) |
| `DEBT-UI-<n>` | dmg-ui | `debt.md` |
| `DOC-NN` (правила формата документации, D-114) | dmg-core | `node_modules/dmg-core/docs/reference/rules.md`, раздел «DOC» |
| `DISC-<n>` | dmg-core | `discussion.md` |
| `DISC-UI-<n>` | dmg-ui | `discussion.md` |
| `DISC-OS-<n>` | u7-school | `roadmap/discussion.md` (с трека `docs-tree`) |
| `D-PL-<n>` | polis | `~/dev/kalki/polis/docs/decisions.md` |
| `C-DEBT-<n>`, `T-DEBT-<n>`, `D-DEBT-<n>` | polis | `~/dev/kalki/polis/conductor/debt/` |
| `DISC-PL-<n>` | polis | `~/dev/kalki/polis/roadmap/discussion.md` |

## 3. Почему без нумератора

CLI-нумератор (выдача номера, проверка ссылок) рассматривали и отвергли: дубли снимает правило владения префиксом, а скрипт лишь экономит grep. К нему стоит вернуться, если дубль повторится при этом правиле, репо станет больше или агенты начнут параллельно писать в один реестр.
