import type { CampaignContext } from '@u7-scl/domain/peer-review/contract';
import type { LocalZone } from '@u7-scl/kernel';
import type { ReviewCard, ReviewPersonStatus } from '@u7-scl/ui';
import type { TextBuilder } from 'dmg-ui/chat-ui';
import { OUTCOME_LABELS, SIDE_LABELS, UNKNOWN_NAME } from './review-texts';

/** Подписи статуса участника: исходы учёбы и «учится». */
const STATUS_LABELS: Readonly<Record<ReviewPersonStatus, string>> = {
  ...OUTCOME_LABELS,
  studying: 'учится',
};

/** Повод отзыва по контексту кампании. */
const OCCASION_LABELS: Readonly<Record<CampaignContext, string>> = {
  stream_fate: 'итог учёбы',
};

/**
 * Карточка одного отзыва в чате — общая у экранов чтения отзывов (кирпич
 * модуля, вход `public.ts`): повод, поток, дата, кто кому — имя, роль и
 * статус — и текст. Имена не склоняются: «итог учёбы — Андрей», а не
 * «Андрея». Дата — в зоне места собеседника (D-90).
 */
export class ReviewCardText {
  constructor(private readonly zone: LocalZone) {}

  /** Дописывает карточку к тексту экрана, начиная с нового абзаца. */
  appendTo(text: TextBuilder, card: ReviewCard): TextBuilder {
    text.paragraph();
    if (card.occasion !== undefined) {
      const { context, subject, subjectOutcome } = card.occasion;
      text
        .text(
          `🎯 Повод: ${OCCASION_LABELS[context]} — ${subject ?? UNKNOWN_NAME}, ${OUTCOME_LABELS[subjectOutcome]}`,
        )
        .line();
    }
    if (card.stream !== undefined) {
      text.text(`📚 Поток: «${card.stream}»`).line();
    }
    return text
      .text(`📅 Дата: ${this.zone.formatDate(card.writtenAt)}`)
      .line()
      .text(`✍️ От: ${ReviewCardText.person(card.author)}`)
      .line()
      .text(`👤 Кому: ${ReviewCardText.person(card.recipient)}`)
      .paragraph()
      .text(`💬 «${card.text}»`);
  }

  /** «Имя (роль, статус)»; нет имени — «неизвестно». */
  private static person(person: ReviewCard['author']): string {
    const status =
      person.status === undefined ? '' : `, ${STATUS_LABELS[person.status]}`;
    return `${person.name ?? UNKNOWN_NAME} (${SIDE_LABELS[person.role]}${status})`;
  }
}
