import {
  GetReviewOccasionsUcDef,
  ListScopeReviewsUcDef,
  REVIEW_TEXT_MAX_LENGTH,
} from '@u7-scl/domain/peer-review/contract';
import {
  GetStreamMembersUcDef,
  GetStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ReviewCard } from '../shared/review-card';
import { reviewCount } from '../shared/review-data';
import { STREAM_A, STREAM_TITLE } from '../shared/review-examples';

/** Адрес примеров: поток и номер карточки. */
const at = (page: number) => ({ streamId: STREAM_A, page });

const MENTOR_NAME = 'Алексей Ментор';
const STUDENT_NAME = 'Иван Студентов';
const PEER_NAME = 'Ольга Студентова';

/** Длинное имя для худшего примера (40 знаков — предел имени). */
const LONG_NAME = 'Константин Александрович Вымышленный-Прим';

/** Старт потока примеров: 01.09.2026. */
const STARTED = Date.UTC(2026, 8, 1, 4, 0);
/** Итог субъекта примеров: 18.09.2026. */
const SETTLED = Date.UTC(2026, 8, 18, 12, 0);
/** Время отзыва примеров: 20.09.2026 10:00 UTC. */
const AT = Date.UTC(2026, 8, 20, 10, 0);

/** Шапка повода примеров: поток, ментор и срок учёбы. */
const STUDY = {
  stream: STREAM_TITLE,
  mentor: MENTOR_NAME,
  studiedFrom: STARTED,
  settledAt: SETTLED,
} as const;

/** Отзыв субъекта о менторе: повод — итог автора. */
const TO_MENTOR = {
  occasion: {
    context: 'stream_fate',
    subject: STUDENT_NAME,
    subjectOutcome: 'completed_passed',
    ...STUDY,
  },
  writtenAt: AT,
  author: { name: STUDENT_NAME, role: 'student', status: 'completed_passed' },
  recipient: { name: MENTOR_NAME, role: 'mentor' },
  text: 'Объясняет понятно, всегда на связи.',
} as const;

/**
 * Отзывы потока S07, по одной карточке: номер карточки — параметр адреса,
 * новые сверху; номер за концом — последняя карточка. Поток, ментор и срок
 * учёбы — в шапке повода карточки. Ссылка уведомления
 * открывает карточку своего отзыва (`reviewId`). Выход «К потоку» принимает
 * мост старого механизма.
 */
export const ScopeReviewsScreenDef = ScreenDef.define({
  name: 'scopeReviews',
  label: '💬 Отзывы потока',
  description:
    'Отзывы потока по одному: повод с потоком и сроком учёбы, дата, автор и адресат с ролью и статусом, листание.',
  hint: 'Прочитай, что участники потока написали друг о друге',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    page: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(0),
      v.description('Номер карточки отзыва, с нуля'),
    ),
    reviewId: v.optional(
      F.uuid('отзыва, чью карточку открыть; номер тогда не важен'),
    ),
  }),
  reads: [
    GetStreamUcDef,
    ListScopeReviewsUcDef,
    GetReviewOccasionsUcDef,
    GetStreamMembersUcDef,
    GetUsersByIdsUcDef,
  ],
  data: v.object({
    review: v.optional(ReviewCard),
    index: reviewCount('Фактический номер показанной карточки, с нуля'),
    total: reviewCount('Число отзывов потока'),
  }),
  actions: {
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущий отзыв.',
      hint: 'Вернуться к более новому отзыву',
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующий отзыв.',
      hint: 'Показать более ранний отзыв',
    },
    toStream: {
      label: '⬅️ К потоку',
      description: 'Возврат в карточку потока.',
      hint: 'Вернуться к карточке потока',
    },
  },
  exits: {
    toStream: {
      label: 'К потоку',
      description: 'Человек вернулся в карточку потока.',
      data: v.object({ streamId: F.uuid('потока') }),
    },
  },
  examples: {
    empty: {
      label: 'Отзывов нет',
      description: 'Об участниках потока ещё не писали.',
      params: at(0),
      data: { index: 0, total: 0 },
    },
    toMentor: {
      label: 'Студент о менторе',
      description:
        'Единственный отзыв: автор — студент, чей итог открыл кампанию; без листания.',
      params: at(0),
      data: { review: TO_MENTOR, index: 0, total: 1 },
    },
    toClassmate: {
      label: 'Студент об одногруппнике',
      description:
        'Средняя карточка: адресат-одногруппник со статусом «учится», листание в обе стороны.',
      params: at(1),
      data: {
        review: {
          ...TO_MENTOR,
          occasion: { ...TO_MENTOR.occasion, subjectOutcome: 'dropped' },
          author: { name: STUDENT_NAME, role: 'student', status: 'dropped' },
          recipient: { name: PEER_NAME, role: 'student', status: 'studying' },
          text: 'Надёжный напарник по проекту.',
        },
        index: 1,
        total: 3,
      },
    },
    toStudent: {
      label: 'Ментор о студенте',
      description:
        'Последняя карточка: автор — ментор, адресат — студент, чей итог открыл кампанию.',
      params: at(2),
      data: {
        review: {
          ...TO_MENTOR,
          occasion: {
            ...TO_MENTOR.occasion,
            subjectOutcome: 'completed_not_passed',
          },
          author: { name: MENTOR_NAME, role: 'mentor' },
          recipient: {
            name: STUDENT_NAME,
            role: 'student',
            status: 'completed_not_passed',
          },
          text: 'Рос от занятия к занятию, стоит подтянуть тесты.',
        },
        index: 2,
        total: 3,
      },
    },
    unknownNames: {
      label: 'Имена неизвестны',
      description:
        'Профили автора и адресата не найдены, повода (кампании) нет.',
      params: at(0),
      data: {
        review: {
          writtenAt: AT,
          author: { role: 'student', status: 'never_started' },
          recipient: { role: 'student' },
          text: 'Так и не вышел на связь.',
        },
        index: 0,
        total: 1,
      },
    },
    longest: {
      label: 'Предельный отзыв',
      description:
        'Худший случай длины: текст предельной длины, длинные имена и название потока в шапке повода.',
      params: at(0),
      data: {
        review: {
          occasion: {
            context: 'stream_fate',
            subject: LONG_NAME,
            subjectOutcome: 'completed_not_passed',
            stream: `${STREAM_TITLE} — ${'Углублённый курс '.repeat(4)}`.slice(
              0,
              80,
            ),
            mentor: LONG_NAME,
            studiedFrom: STARTED,
            settledAt: SETTLED,
          },
          writtenAt: AT,
          author: {
            name: LONG_NAME,
            role: 'student',
            status: 'completed_not_passed',
          },
          recipient: { name: LONG_NAME, role: 'student', status: 'studying' },
          text: 'Слово '
            .repeat(REVIEW_TEXT_MAX_LENGTH)
            .slice(0, REVIEW_TEXT_MAX_LENGTH),
        },
        index: 4,
        total: 12,
      },
    },
  },
});
