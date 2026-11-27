import { ScopeReviewsScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import {
  OUTCOME_LABELS,
  SIDE_LABELS,
  UNKNOWN_NAME,
} from '../shared/review-texts';

/** Пустой поток. */
const EMPTY_TEXT = '💬 Отзывов по потоку пока нет.';

/**
 * Отзывы потока в беседе: заголовок с названием потока и «· Стр. i/N» при
 * нескольких страницах, шапка адресата один раз на группу, под ней отзывы с
 * подписью автора — роль и (у автора-студента) исход.
 */
export const ScopeReviewsView = ScreenPresenter.of(ScopeReviewsScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(ScopeReviewsScreenDef.label);
    if (data.groups.length === 0) return kit.message(EMPTY_TEXT, kit.options);
    const text = new TextBuilder().bold('💬 Отзывы');
    if (data.pages > 1) text.text(` · Стр. ${data.page + 1}/${data.pages}`);
    text.text(` — поток «${data.title}»`);
    for (const group of data.groups) {
      text
        .paragraph()
        .text(`👤 ${group.name ?? UNKNOWN_NAME} (${SIDE_LABELS[group.role]}):`);
      for (const review of group.reviews) {
        const outcome =
          review.authorOutcome === undefined
            ? ''
            : ` · ${OUTCOME_LABELS[review.authorOutcome]}`;
        text
          .line()
          .text(
            `«${review.text}» — ${review.author ?? UNKNOWN_NAME} (${SIDE_LABELS[review.authorRole]}${outcome})`,
          );
      }
    }
    return kit.message(text.build(), kit.options);
  },
});
