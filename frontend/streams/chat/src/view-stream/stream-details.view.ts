import { StreamDetailsScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Ни одного заполненного поля — одна строка вместо деталей. */
const EMPTY = 'Расширенная информация пока не добавлена.';

/** Поля деталей в порядке показа: подпись и значение из данных. */
const FIELDS = [
  ['🎯 Цель', 'goal'],
  ['🏆 Результат', 'result'],
  ['📜 Правила', 'rules'],
  ['👤 Целевая аудитория', 'targetAudience'],
  ['📝 Дополнительно', 'additional'],
] as const;

/**
 * Детали потока в беседе: название, только заполненные поля; ни одного —
 * заглушка. Возврат на карточку — автокнопка «Назад» беседы (D-UI-108).
 */
export const StreamDetailsView = ScreenPresenter.of(StreamDetailsScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamDetailsScreenDef.label);
    const text = new TextBuilder().bold(`📋 Детали: ${data.title}`);
    const filled = FIELDS.filter(([, field]) => data[field] !== undefined);
    if (filled.length === 0) {
      return kit.message(text.paragraph().italic(EMPTY).build());
    }
    for (const [label, field] of filled) {
      text.paragraph().bold(`${label}:`).text(` ${data[field]}`);
    }
    return kit.message(text.build());
  },
});
