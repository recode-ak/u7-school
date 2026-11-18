import {
  ListScopeReviewsUcDef,
  type StudentOutcome,
} from '@u7-scl/domain/peer-review/contract';
import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { SchoolHubScreenDef } from './school-hub.screen';

/**
 * Исход автора-студента — значения `StudentOutcome` контракта peer-review:
 * схему контракт не отдаёт, только тип; `satisfies` держит список в домене.
 */
const authorOutcome = v.pipe(
  v.picklist([
    'completed_passed',
    'completed_not_passed',
    'dropped',
    'never_started',
  ] as const satisfies readonly StudentOutcome[]),
  v.description('Исход учёбы автора-студента на момент отзыва'),
);

/** Карточка отзыва: имя не найдено — поля нет, представление пишет «неизвестно». */
const reviewCard = v.object({
  mentor: v.optional(v.pipe(v.string(), v.description('Имя ментора'))),
  author: v.optional(v.pipe(v.string(), v.description('Имя автора отзыва'))),
  authorOutcome: v.optional(authorOutcome),
  stream: v.optional(v.pipe(v.string(), v.description('Название потока'))),
  createdAt: v.pipe(
    v.number(),
    v.integer(),
    v.description('Время создания отзыва (мс, UTC)'),
  ),
  text: v.pipe(v.string(), v.description('Текст отзыва')),
});

/** Время отзыва примеров: 20.09.2026 10:00 UTC. */
const AT = Date.UTC(2026, 8, 20, 10, 0);

/** Карточка примеров с известными именами. */
const CARD = {
  mentor: 'Алексей Ментор',
  author: 'Иван Студент',
  authorOutcome: 'completed_passed',
  stream: 'JS Core — Поток 1',
  createdAt: AT,
  text: 'Объясняет понятно, всегда на связи.',
} as const;

/**
 * Отзывы студентов о менторах школы, по одной карточке: номер карточки —
 * параметр адреса, каждая страница читает свежие данные; номер больше
 * последней — последняя карточка.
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
  reads: [ListStreamsUcDef, ListScopeReviewsUcDef, GetUsersByIdsUcDef],
  data: v.object({
    review: v.optional(reviewCard),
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
    hub: {
      label: '⬅️ Назад в школу',
      description: 'Возврат в хаб школы.',
      to: (): readonly AnyScreenDef[] => [SchoolHubScreenDef],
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
          authorOutcome: 'completed_not_passed',
          createdAt: AT + 86_400_000,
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
          authorOutcome: CARD.authorOutcome,
          stream: CARD.stream,
          createdAt: CARD.createdAt,
          text: CARD.text,
        },
        index: 0,
        total: 1,
      },
    },
  },
});
