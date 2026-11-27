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

type Occasion = NonNullable<ReviewCard['occasion']>;

/** Повод отзыва по контексту кампании. */
const OCCASION_LABELS: Readonly<Record<CampaignContext, string>> = {
  stream_fate: 'итог учёбы',
};

/**
 * Карточка одного отзыва в чате — общая у экранов чтения отзывов (кирпич
 * модуля, вход `public.ts`). Шапка учёбы: повод, поток, ментор потока и срок
 * учёбы — со старта потока до итога; ниже — когда написан, кто кому (имя,
 * роль, статус) и текст. Имена не склоняются: «итог учёбы — Андрей», а не
 * «Андрея». Даты — в зоне места собеседника (D-90).
 */
export class ReviewCardText {
  constructor(private readonly zone: LocalZone) {}

  /** Дописывает карточку к тексту экрана, начиная с нового абзаца. */
  appendTo(text: TextBuilder, card: ReviewCard): TextBuilder {
    text.paragraph();
    if (card.occasion !== undefined) {
      this.occasion(text, card.occasion);
      text.paragraph();
    }
    return text
      .text(`📅 Отзыв написан: ${this.zone.formatDate(card.writtenAt)}`)
      .line()
      .text(`✍️ От: ${ReviewCardText.person(card.author)}`)
      .line()
      .text(`👤 Кому: ${ReviewCardText.person(card.recipient)}`)
      .paragraph()
      .text(`💬 «${card.text}»`);
  }

  /** Шапка учёбы; начала нет — только дата итога. */
  private occasion(text: TextBuilder, occasion: Occasion): void {
    const { context, subject, subjectOutcome } = occasion;
    text
      .text(
        `🎯 Повод: ${OCCASION_LABELS[context]} — ${subject ?? UNKNOWN_NAME}, ${OUTCOME_LABELS[subjectOutcome]}`,
      )
      .line();
    if (occasion.stream !== undefined) {
      text.text(`📚 Поток: «${occasion.stream}»`).line();
    }
    text.text(`🧑‍🏫 Ментор потока: ${occasion.mentor ?? UNKNOWN_NAME}`).line();
    const settled = this.zone.formatDate(occasion.settledAt);
    text.text(
      occasion.studiedFrom === undefined
        ? `🗓 Итог учёбы: ${settled}`
        : `🗓 Учёба: ${this.zone.formatDate(occasion.studiedFrom)} — ${settled}`,
    );
  }

  /** «Имя (роль, статус)»; нет имени — «неизвестно». */
  private static person(person: ReviewCard['author']): string {
    const status =
      person.status === undefined ? '' : `, ${STATUS_LABELS[person.status]}`;
    return `${person.name ?? UNKNOWN_NAME} (${SIDE_LABELS[person.role]}${status})`;
  }
}
