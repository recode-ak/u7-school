import {
  CampaignContextSchema,
  StudentOutcomeSchema,
} from '@u7-scl/domain/peer-review/contract';
import { F } from 'dmg-core';
import * as v from 'valibot';
import { ReviewSide } from './review-data';

/**
 * Статус участника отзыва в потоке: исход учёбы или «учится». У автора-студента
 * — снимок исхода на момент отзыва, у студента, по чьему итогу открыта
 * кампания, — исход кампании, у одногруппника — статус в потоке сейчас.
 */
export const ReviewPersonStatus = v.pipe(
  v.picklist([
    'studying',
    'completed_passed',
    'completed_not_passed',
    'dropped',
    'never_started',
  ]),
  v.description('Статус студента в потоке: учится или исход учёбы'),
);

/** Участник отзыва: имя, роль и (у студента) статус. */
const person = (who: string) =>
  v.object({
    name: v.optional(
      v.pipe(v.string(), v.description(`Имя ${who}; нет — профиль не найден`)),
    ),
    role: ReviewSide,
    status: v.optional(ReviewPersonStatus),
  });

/** Повод отзыва — кампания: её контекст, субъект и его исход. */
const occasion = v.object({
  context: CampaignContextSchema,
  subject: v.optional(
    v.pipe(
      v.string(),
      v.description('Имя студента, чей итог открыл кампанию; нет — не найдено'),
    ),
  ),
  subjectOutcome: StudentOutcomeSchema,
});

/**
 * Карточка одного отзыва — общая у всех экранов чтения отзывов: что за повод,
 * когда, кто кому (имя, роль, статус) и текст. Читатель понимает отзыв без
 * соседних карточек.
 */
export const ReviewCard = v.object({
  occasion: v.optional(occasion),
  stream: v.optional(
    v.pipe(
      v.string(),
      v.description(
        'Название потока; нет — поток уже назван заголовком экрана или не найден',
      ),
    ),
  ),
  writtenAt: v.pipe(
    v.number(),
    v.integer(),
    v.description('Время отзыва (мс, UTC)'),
  ),
  author: person('автора'),
  recipient: person('адресата'),
  text: F.sensitive(v.pipe(v.string(), v.description('Текст отзыва'))),
});

export type ReviewCard = v.InferOutput<typeof ReviewCard>;
export type ReviewPersonStatus = v.InferOutput<typeof ReviewPersonStatus>;
