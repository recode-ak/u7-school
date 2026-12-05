import { ReviewCardText } from '@u7-scl/fe-peer-review-chat/public';
import { LocalZone } from '@u7-scl/kernel';
import { SchoolReviewsScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';

/**
 * Отзывы о школе в беседе: заголовок с «· i/N» при нескольких отзывах и
 * общая карточка отзыва модуля `peer-review` (вход `public`). Возврат в хаб
 * — автокнопка «Назад» беседы (D-UI-108).
 */
export const SchoolReviewsView = ScreenPresenter.of(SchoolReviewsScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) {
      return kit.message(SchoolReviewsScreenDef.label);
    }
    if (data.review === undefined) {
      return kit.message('💬 Пока нет отзывов о школе.');
    }
    const text = new TextBuilder().bold('💬 Отзывы о школе');
    if (data.total > 1) text.text(` · ${data.index + 1}/${data.total}`);
    new ReviewCardText(LocalZone.of(context.timeZone)).appendTo(
      text,
      data.review,
    );
    return kit.message(
      text.build(),
      ViewRows.of(kit.options).join('pages', ['prev', 'next']).options,
    );
  },
});
