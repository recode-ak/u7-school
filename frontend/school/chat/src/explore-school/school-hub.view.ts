import { SchoolHubScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Хаб школы в беседе: название жирным, описание, менторы; сообщество — вариант-
 * действие, ссылка живёт на экране сообщества.
 */
export const SchoolHubView = ScreenPresenter.of(SchoolHubScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(SchoolHubScreenDef.label);
    const text = new TextBuilder()
      .bold(`🏫 ${data.name}`)
      .paragraph()
      .text(data.description);
    if (data.mentors.length > 0) {
      text
        .paragraph()
        .bold('Наши менторы:')
        .text(` ${data.mentors.join(', ')}`);
    }
    return kit.message(text.build());
  },
});
