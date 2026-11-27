import type { StudentOutcome } from '@u7-scl/domain/peer-review/contract';
import { LocalZone } from '@u7-scl/kernel';
import { SchoolReviewsScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Подписи исходов автора-студента — копия подписей модуля `peer-review`
 * (`frontend/peer-review/chat/src/shared/review-texts.ts`): представления
 * модулей друг друга не импортируют, общий модуль — при выносе общего.
 */
const OUTCOME_LABELS: Readonly<Record<StudentOutcome, string>> = {
  completed_passed: 'завершил и прошел',
  completed_not_passed: 'завершил и не прошел',
  dropped: 'забросил',
  never_started: 'не начал',
};

/** Имени нет в профилях или потока нет среди потоков школы. */
const UNKNOWN = 'неизвестно';

/**
 * Отзывы о школе в беседе: заголовок с «· i/N» при нескольких отзывах и
 * карточка; дата — в зоне места собеседника (D-90). Возврат в хаб —
 * автокнопка «Назад» беседы (D-UI-108).
 */
export const SchoolReviewsView = ScreenPresenter.of(SchoolReviewsScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) {
      return kit.message(SchoolReviewsScreenDef.label);
    }
    const review = data.review;
    if (review === undefined) {
      return kit.message('💬 Пока нет отзывов о школе.');
    }
    const outcome =
      review.authorOutcome === undefined
        ? ''
        : ` · ${OUTCOME_LABELS[review.authorOutcome]}`;
    const date = LocalZone.of(context.timeZone).formatDate(review.createdAt);
    const text = new TextBuilder().bold('💬 Отзывы о школе');
    if (data.total > 1) text.text(` · ${data.index + 1}/${data.total}`);
    text
      .paragraph()
      .text(`👨‍🏫 Ментор: ${review.mentor ?? UNKNOWN}`)
      .line()
      .text(`👤 От: ${review.author ?? UNKNOWN} (студент${outcome})`)
      .line()
      .text(`📚 Поток: ${review.stream ?? UNKNOWN}`)
      .line()
      .text(`📅 Дата: ${date}`)
      .paragraph()
      .text(`💬 «${review.text}»`);
    return kit.message(text.build());
  },
});
