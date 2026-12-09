import { ReviewCardText } from '@u7-scl/fe-peer-review-chat/public';
import { LocalZone } from '@u7-scl/kernel';
import { ProfileReviewsScreenDef, ProfileScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';

/** Пусто у владельца: пол и обращение известны. */
const OWN_EMPTY = '📭 Тебе пока не написали ни одного отзыва.';

/** Пусто у чужого профиля: нейтрально, пол неизвестен. */
const OTHER_EMPTY = '📭 Отзывов об этом человеке пока нет.';

/**
 * Отзывы о человеке в беседе: заголовок для своих и чужих, «Отзывов: N ·
 * потоков: M» (без `M`, когда его нет), «· i/N» при нескольких отзывах и общая
 * карточка отзыва модуля `peer-review` (вход `public`). Возврат — автокнопка
 * «Назад» беседы.
 *
 * @see ./profile-reviews.view.test.ts
 */
export const ProfileReviewsView = ScreenPresenter.of(ProfileReviewsScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(ProfileReviewsScreenDef.label);

    const text = new TextBuilder().bold(
      data.owner
        ? ProfileScreenDef.actions.myReviews.label
        : ProfileReviewsScreenDef.label,
    );
    if (data.review === undefined) {
      text.paragraph().text(data.owner ? OWN_EMPTY : OTHER_EMPTY);
      return kit.message(text.build(), kit.options);
    }

    if (data.total > 1) text.text(` · ${data.index + 1}/${data.total}`);
    const streams =
      data.streams === undefined ? '' : ` · потоков: ${data.streams}`;
    text.paragraph().bold('Отзывов:').text(` ${data.total}${streams}`);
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
