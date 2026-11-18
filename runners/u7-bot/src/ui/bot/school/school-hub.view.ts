import { SchoolHubScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Хаб школы в беседе: название жирным, описание, менторы, ссылка на
 * сообщество — в тексте, кнопки-ссылки у вида нет.
 */
export const SchoolHubView = ScreenPresenter.of(SchoolHubScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(SchoolHubScreenDef.label);
    const text = new TextBuilder()
      .bold(`🏫 ${data.name}`)
      .paragraph()
      .text(data.description);
    if (data.mentors.length > 0) {
      text.paragraph().text(`Наши менторы: ${data.mentors.join(', ')}`);
    }
    text.paragraph().link('👥 Сообщество школы', data.communityUrl);
    return kit.message(text.build());
  },
});
