import { SchoolCommunityScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Сообщество школы в беседе: что оно даёт и ссылка на группу
 * фрагментом-ссылкой (кнопки-ссылки у вида нет). Вариант `back` убран:
 * возврат — действие «⬅️ Назад в школу».
 */
export const SchoolCommunityView = ScreenPresenter.of(
  SchoolCommunityScreenDef,
  {
    render: ({ data }, kit) => {
      const options = kit.options.filter((option) => option.kind !== 'back');
      if (data === undefined) {
        return kit.message(SchoolCommunityScreenDef.label, options);
      }
      const text = new TextBuilder()
        .bold('👥 Сообщество школы')
        .paragraph()
        .text('В сообществе школы:')
        .line()
        .text('— анонсы и новости школы;')
        .line()
        .text('— отзывы: можно прочитать и оставить свой;')
        .line()
        .text('— вопросы участникам и организаторам школы.')
        .paragraph()
        .link('Перейти в группу сообщества', data.communityUrl);
      return kit.message(text.build(), options);
    },
  },
);
