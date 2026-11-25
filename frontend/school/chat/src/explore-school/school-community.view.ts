import { SchoolCommunityScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Сообщество школы в беседе: что оно даёт и ссылка на группу
 * фрагментом-ссылкой (кнопки-ссылки у вида нет). Возврат в хаб — автокнопка
 * «Назад» беседы (D-UI-108).
 */
export const SchoolCommunityView = ScreenPresenter.of(
  SchoolCommunityScreenDef,
  {
    render: ({ data }, kit) => {
      if (data === undefined) {
        return kit.message(SchoolCommunityScreenDef.label);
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
      return kit.message(text.build());
    },
  },
);
