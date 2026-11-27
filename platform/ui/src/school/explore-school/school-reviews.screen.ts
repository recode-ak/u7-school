import {
  GetReviewOccasionsUcDef,
  ListScopeReviewsUcDef,
} from '@u7-scl/domain/peer-review/contract';
import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ReviewCard } from '../../peer-review/shared/review-card';

/** Старт потока примеров: 01.09.2026. */
const STARTED = Date.UTC(2026, 8, 1, 4, 0);
/** Итог автора примеров: 18.09.2026. */
const SETTLED = Date.UTC(2026, 8, 18, 12, 0);
/** Время отзыва примеров: 20.09.2026 10:00 UTC. */
const AT = Date.UTC(2026, 8, 20, 10, 0);

/**
 * Карточка примеров с известными именами: повод — итог автора, шапка — поток,
 * ментор и срок учёбы.
 */
const CARD = {
  occasion: {
    context: 'stream_fate',
    subject: 'Иван Студент',
    subjectOutcome: 'completed_passed',
    stream: 'JS Core — Поток 1',
    mentor: 'Алексей Ментор',
    studiedFrom: STARTED,
    settledAt: SETTLED,
  },
  writtenAt: AT,
  author: { name: 'Иван Студент', role: 'student', status: 'completed_passed' },
  recipient: { name: 'Алексей Ментор', role: 'mentor' },
  text: 'Объясняет понятно, всегда на связи.',
} as const;

/**
 * Отзывы студентов о менторах школы, по одной карточке отзыва (общая
 * `ReviewCard` модуля `peer-review`), новые сверху: номер карточки —
 * параметр адреса, каждая страница читает свежие данные; номер больше
 * последней — последняя карточка. Возврат в хаб — автокнопка «Назад»
 * беседы (D-UI-108).
 */
export const SchoolReviewsScreenDef = ScreenDef.define({
  name: 'schoolReviews',
  label: 'Отзывы о школе',
  description: 'Отзывы студентов о менторах в потоках школы.',
  params: v.strictObject({
    page: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(0),
      v.description('Номер карточки отзыва, с нуля'),
    ),
  }),
  reads: [
    ListStreamsUcDef,
    ListScopeReviewsUcDef,
    GetReviewOccasionsUcDef,
    GetUsersByIdsUcDef,
  ],
  data: v.object({
    review: v.optional(ReviewCard),
    index: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(0),
      v.description('Фактический номер показанной карточки, с нуля'),
    ),
    total: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(0),
      v.description('Число отзывов о школе'),
    ),
  }),
  actions: {
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущий отзыв.',
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующий отзыв.',
    },
  },
  examples: {
    empty: {
      label: 'Отзывов нет',
      description: 'О менторах школы ещё не писали.',
      params: { page: 0 },
      data: { index: 0, total: 0 },
    },
    single: {
      label: 'Один отзыв',
      description: 'Единственная карточка — без индикатора и листания.',
      params: { page: 0 },
      data: { review: CARD, index: 0, total: 1 },
    },
    middle: {
      label: 'Вторая из трёх',
      description: 'Средняя карточка — листание в обе стороны.',
      params: { page: 1 },
      data: {
        review: {
          ...CARD,
          occasion: {
            ...CARD.occasion,
            subjectOutcome: 'completed_not_passed',
          },
          author: { ...CARD.author, status: 'completed_not_passed' },
          writtenAt: AT + 86_400_000,
          text: 'Сложно, но полезно.',
        },
        index: 1,
        total: 3,
      },
    },
    unknownNames: {
      label: 'Имена неизвестны',
      description: 'Профили ментора и автора не найдены.',
      params: { page: 0 },
      data: {
        review: {
          occasion: {
            context: CARD.occasion.context,
            subjectOutcome: CARD.occasion.subjectOutcome,
            stream: CARD.occasion.stream,
            studiedFrom: STARTED,
            settledAt: SETTLED,
          },
          writtenAt: CARD.writtenAt,
          author: { role: 'student', status: CARD.author.status },
          recipient: { role: 'mentor' },
          text: CARD.text,
        },
        index: 0,
        total: 1,
      },
    },
  },
});
