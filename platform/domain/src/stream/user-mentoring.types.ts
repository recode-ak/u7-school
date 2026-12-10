import { F } from 'dmg-core';
import * as v from 'valibot';
import { StreamState } from './stream/stream.state';
import { StreamProgressSummaryVo } from './stream-progress.types';
import { StudyOutcomeVo } from './student/study-outcome.types';

/** Корзина исходов: участников с одним исходом «статус + причина». */
export const OutcomeCountVo = v.pipe(
  v.object({
    ...StudyOutcomeVo.entries,
    count: F.int('Участников с этим исходом'),
  }),
  v.description('Число участников с одним исходом'),
);
export type OutcomeCount = v.InferOutput<typeof OutcomeCountVo>;

const OutcomeCountsVo = v.pipe(
  v.array(OutcomeCountVo),
  v.description(
    'Исходы участников: статусы по порядку участника (зачислен, учится, ушёл, пройден; пройден, но не освоен; не пройден), у ушедших — без причины, сам, снят ментором, за бездействие; нулевые не отдаются',
  ),
);

/** Строка сводки «Менторство»: поток, который человек ведёт или вёл. */
export const UserMentoringRowVo = v.pipe(
  v.object({
    streamId: F.uuid('потока'),
    title: F.string('Название потока'),
    status: StreamState.entries.status,
    startDate: F.timestamp('начала потока'),
    completedAt: v.pipe(
      v.optional(F.timestamp('завершения потока')),
      v.description('Завершение потока; не завершён — нет'),
    ),
    students: F.int(
      'Участников потока: людей, у человека с повтором — одна самая новая запись-участник',
    ),
    outcomes: OutcomeCountsVo,
    breakdown: v.pipe(
      v.optional(StreamProgressSummaryVo),
      v.description(
        'Разбивка исходов как у `getStreamProgress`: тот же блок, что в шапке «Студентов» потока. Отдаётся всегда; необязательно до Ф4 profile-cards (совместимость экранов), затем станет обязательным',
      ),
    ),
  }),
  v.description('Поток ментора с исходами участников'),
);
export type UserMentoringRow = v.InferOutput<typeof UserMentoringRowVo>;

/** Итоги сводки «Менторство» по всем потокам. */
export const UserMentoringSummaryVo = v.pipe(
  v.object({
    people: F.int('Различных людей среди участников всех потоков'),
    outcomes: OutcomeCountsVo,
    breakdown: v.pipe(
      v.optional(StreamProgressSummaryVo),
      v.description(
        'Сумма разбивок потоков: человек в двух потоках — в каждом. Отдаётся всегда; необязательно до Ф4 (совместимость экранов)',
      ),
    ),
  }),
  v.description('Итоги менторства по всем потокам'),
);
export type UserMentoringSummary = v.InferOutput<typeof UserMentoringSummaryVo>;

/** Сводка «Менторство» человека: его потоки и итоги. */
export const UserMentoringVo = v.pipe(
  v.object({
    streams: v.pipe(
      v.array(UserMentoringRowVo),
      v.description(
        'Потоки, где человек — ментор, свежие по старту сверху; статус как есть',
      ),
    ),
    summary: v.pipe(
      v.optional(UserMentoringSummaryVo),
      v.description('Итоги; потоков нет — нет'),
    ),
  }),
  v.description('Сводка менторства человека'),
);
export type UserMentoring = v.InferOutput<typeof UserMentoringVo>;
