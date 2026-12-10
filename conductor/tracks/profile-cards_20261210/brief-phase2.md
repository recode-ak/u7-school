# Бриф Ф2: `dmg-ui` — выбор из списка, показ смысла поля

**Трек:** `profile-cards_20261210` · [plan](./plan.md) · решения пакета — D-UI-159, D-UI-160 (`~/dev/tools/dmg/dmg-ui/docs/decisions.md`). Выпуск — `dmg-ui 0.27.0` (слом D-UI-160).

## Срез А — смысл поля (D-UI-160)

| Было | Станет | Где |
|---|---|---|
| пример поля виден всегда | скрыт; `fieldShow({ example: true })` включает | `core/src/schema/field-show.ts` (новый), `FieldDescription.describe` |
| подсказка видна всегда | `fieldShow({ hint: false })` скрывает | то же |
| подпись всегда в вопросе | `fieldShow({ label: false })` → `labelHidden: true`; итог и полоса — с подписью | `FieldShape`, `WizardReplies`, `ConversationReplies.field`, `web-ui` `page-renderer` |
| М=1: «След.» + «Отмена» | «След.» только у `choices` и необязательного | `WizardReplies.single` |
| М=1: подсказка строкой под «Введи:» | абзацем | `ConversationReplies.field` |

Тесты: `field-description` (умолчание, слои, правка `fields` через `show`), `wizard-replies` (М=1 без «След.», с «След.» у набора и необязательного; подсказка абзацем; скрытая подпись), `page-renderer` (пример по метке).

## Срез Б — выбор из списка (D-UI-159)

| Было | Станет | Где |
|---|---|---|
| `RowSpec { list, key, label }` | `+ many?, chosen?, line?` | `screen-def.types.ts`, `ActionRows`, `Choice` строки (`line?`, `chosen?`) |
| UI-38 — путь, ключ, подпись | `+ chosen: boolean`, `line: string` | `graph/rules/row-action.rule.ts` |
| строки — кнопки с подписью | `choices: { name: 'numbers' }` у представления: номера с метками, блок `N. строка` в тексте, ряды поровну; без записи — «✅ » у отмеченной | `ScreenPresenterSpec`, `ScreenComposer`, `ViewKit.choices` |
| текст — основному действию | одно число → строка N у единственного numbered-действия; вне списка — заметка | `ConversationInput.text` |

Тесты: `action-rows` (line/chosen/many), `row-action.rule` (типы chosen/line), `screen-composer-rows` (номера, метки, блок, `kit.choices`, ряды 10 → 5+5), беседа (номер текстом, вне списка, подтверждение).

## u7-school (после тега)

- Анкета: `pick`/`mark` — `chosen`, `line` (уточнение «Другое» — в `line` из `load`), представление — `choices: { pick: 'numbers', mark: 'numbers' }`, `kit.choices`; `questionnaire-buttons.ts` и список из `questionnaire-text.ts` удаляются.
- Формы даты и времени — `fieldShow({ example: true })`.
- `profile.screen.ts` — `'\n'` в начале подсказки снять.
- Снимки — пересобрать, расхождения сверить глазами.
