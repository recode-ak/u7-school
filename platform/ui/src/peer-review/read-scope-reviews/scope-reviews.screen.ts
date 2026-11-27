import {
  ListScopeReviewsUcDef,
  REVIEW_TEXT_MAX_LENGTH,
  StudentOutcomeSchema,
} from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ReviewSide, reviewCount } from '../shared/review-data';
import { STREAM_A, STREAM_TITLE } from '../shared/review-examples';

const review = v.object({
  author: v.optional(
    v.pipe(v.string(), v.description('Имя автора; нет — профиль не найден')),
  ),
  authorRole: ReviewSide,
  authorOutcome: v.optional(StudentOutcomeSchema),
  text: F.sensitive(v.pipe(v.string(), v.description('Текст отзыва'))),
});

const group = v.object({
  name: v.optional(
    v.pipe(v.string(), v.description('Имя адресата; нет — профиль не найден')),
  ),
  role: ReviewSide,
  reviews: v.pipe(
    v.array(review),
    v.description('Отзывы адресату на странице, по времени'),
  ),
});

/** Адрес примеров: поток и страница. */
const at = (page: number) => ({ streamId: STREAM_A, page });

const MENTOR_NAME = 'Алексей Ментор';
const STUDENT_NAME = 'Иван Студентов';

/** Длинное имя для худших примеров (45 знаков; в примерах режется до 40). */
const LONG_NAME = 'Константин Александрович Вымышленный-Примеров';

/** Страница из восьми отзывов по ~350 знаков: каждый — новый адресат. */
const FULL_PAGE_REVIEWS = Array.from({ length: 8 }, (_, i) => ({
  name: `${LONG_NAME.slice(0, 40)} ${i + 1}`,
  role: 'student' as const,
  reviews: [
    {
      author: `${LONG_NAME.slice(0, 40)} ${i + 9}`,
      authorRole: 'student' as const,
      authorOutcome: 'completed_passed' as const,
      text: `Отзыв ${i + 1}. ${'Работать вместе было полезно и приятно. '.repeat(9)}`.slice(
        0,
        350,
      ),
    },
  ],
}));

/**
 * Отзывы потока S07: страницы целыми отзывами по бюджету текста, внутри —
 * группы по адресатам; прочитать их можно у любого потока по адресу.
 * Выход «К потоку» принимает мост старого механизма.
 */
export const ScopeReviewsScreenDef = ScreenDef.define({
  name: 'scopeReviews',
  label: '💬 Отзывы потока',
  description:
    'Отзывы потока, сгруппированные по адресатам: роли, исход автора-студента, листание страницами.',
  hint: 'Прочитай, что участники потока написали друг о друге',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    page: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(0),
      v.description('Номер страницы отзывов, с нуля'),
    ),
  }),
  reads: [GetStreamUcDef, ListScopeReviewsUcDef, GetUsersByIdsUcDef],
  data: v.object({
    title: v.pipe(v.string(), v.description('Название потока')),
    page: reviewCount('Фактический номер показанной страницы, с нуля'),
    pages: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(1),
      v.description('Число страниц (пустой список — одна пустая страница)'),
    ),
    groups: v.pipe(
      v.array(group),
      v.description('Группы по адресатам страницы, в порядке первого отзыва'),
    ),
  }),
  actions: {
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущая страница отзывов.',
      hint: 'Вернуться к предыдущим отзывам',
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующая страница отзывов.',
      hint: 'Показать следующие отзывы',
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
      data: { title: STREAM_TITLE, page: 0, pages: 1, groups: [] },
    },
    grouped: {
      label: 'Два адресата',
      description:
        'Ментор и студент; авторы с исходами и ментор без исхода, одна страница.',
      params: at(0),
      data: {
        title: STREAM_TITLE,
        page: 0,
        pages: 1,
        groups: [
          {
            name: MENTOR_NAME,
            role: 'mentor',
            reviews: [
              {
                author: STUDENT_NAME,
                authorRole: 'student',
                authorOutcome: 'completed_passed',
                text: 'Объясняет понятно, всегда на связи.',
              },
              {
                author: 'Ольга Студентова',
                authorRole: 'student',
                authorOutcome: 'dropped',
                text: 'Хотелось бы больше практики на занятиях.',
              },
            ],
          },
          {
            name: STUDENT_NAME,
            role: 'student',
            reviews: [
              {
                author: MENTOR_NAME,
                authorRole: 'mentor',
                text: 'Рос от занятия к занятию, стоит подтянуть тесты.',
              },
            ],
          },
        ],
      },
    },
    paged: {
      label: 'Вторая из трёх',
      description: 'Средняя страница: листание в обе стороны.',
      params: at(1),
      data: {
        title: STREAM_TITLE,
        page: 1,
        pages: 3,
        groups: [
          {
            name: STUDENT_NAME,
            role: 'student',
            reviews: [
              {
                author: 'Ольга Студентова',
                authorRole: 'student',
                authorOutcome: 'completed_not_passed',
                text: 'Надёжный напарник по проекту.',
              },
            ],
          },
        ],
      },
    },
    unknownNames: {
      label: 'Имена неизвестны',
      description: 'Профили адресата и автора не найдены.',
      params: at(0),
      data: {
        title: STREAM_TITLE,
        page: 0,
        pages: 1,
        groups: [
          {
            role: 'student',
            reviews: [
              {
                authorRole: 'student',
                authorOutcome: 'never_started',
                text: 'Так и не вышел на связь.',
              },
            ],
          },
        ],
      },
    },
    longSingle: {
      label: 'Один предельный отзыв',
      description:
        'Худший случай длины: текст предельной длины, длинные имена и название потока.',
      params: at(0),
      data: {
        title: `${STREAM_TITLE} — ${'Углублённый курс '.repeat(4)}`.slice(
          0,
          80,
        ),
        page: 0,
        pages: 1,
        groups: [
          {
            name: LONG_NAME.slice(0, 40),
            role: 'student',
            reviews: [
              {
                author: LONG_NAME.slice(0, 40),
                authorRole: 'student',
                authorOutcome: 'completed_passed',
                text: 'Слово '
                  .repeat(REVIEW_TEXT_MAX_LENGTH)
                  .slice(0, REVIEW_TEXT_MAX_LENGTH),
              },
            ],
          },
        ],
      },
    },
    fullPage: {
      label: 'Полная страница',
      description:
        'Худший случай числа отзывов: восемь на странице, каждый — новый адресат.',
      params: at(0),
      data: {
        title: STREAM_TITLE,
        page: 0,
        pages: 2,
        groups: FULL_PAGE_REVIEWS,
      },
    },
  },
});
