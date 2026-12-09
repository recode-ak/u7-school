import { F } from 'dmg-core';
import * as v from 'valibot';
import { ProgressVo } from './student/student.types';
import { StudyOutcomeVo } from './student/study-outcome.types';

/** Строка сводки «Учёба»: одно участие человека в потоке. */
export const UserStudyRowVo = v.pipe(
  v.object({
    studentId: F.uuid('записи студента'),
    streamId: F.uuid('потока'),
    title: v.pipe(
      v.optional(F.string('Название потока')),
      v.description('Название потока; поток не найден — нет'),
    ),
    enrolledAt: F.timestamp('зачисления'),
    endedAt: v.pipe(
      v.optional(F.timestamp('конца участия')),
      v.description(
        'Конец участия: выпуск или уход; у ушедших приблизительный — дата ухода не хранится. У живой записи нет',
      ),
    ),
    ...StudyOutcomeVo.entries,
    steps: v.pipe(
      v.optional(ProgressVo),
      v.description(
        'Шаги программы потока: пройдено из всего; поток не найден — нет',
      ),
    ),
    studyMs: v.pipe(
      v.optional(F.int('Время на шагах в занятиях, мс')),
      v.description(
        'Время на шагах в занятиях, мс; нет шагов со временем или поток не найден — нет',
      ),
    ),
  }),
  v.description('Участие человека в потоке'),
);
export type UserStudyRow = v.InferOutput<typeof UserStudyRowVo>;

/** Ритм занятий: показывается только от `RHYTHM_MIN_WEEKS` недель периода. */
export const StudyRhythmVo = v.pipe(
  v.object({
    periodWeeks: F.int(
      'Недель в периоде учёбы: объединение участий от первого занятия до конца, паузы между потоками не входят',
    ),
    activeWeeks: F.int('Недель периода с занятиями'),
    longestStreak: F.int('Длиннейшая серия соседних недель с занятиями'),
  }),
  v.description('Ритм занятий по неделям школы'),
);
export type StudyRhythm = v.InferOutput<typeof StudyRhythmVo>;

/** Итоги сводки «Учёба»; поля без данных не отдаются. */
export const UserStudySummaryVo = v.pipe(
  v.object({
    since: F.timestamp('первого зачисления среди участий'),
    lastStudyAt: v.pipe(
      v.optional(F.timestamp('последнего занятия')),
      v.description(
        'Последний момент учёбы по всем участиям; занятий нет — нет',
      ),
    ),
    studyDays: v.pipe(
      v.optional(F.int('Дней занятий')),
      v.description('Различных дней школы с занятиями; занятий нет — нет'),
    ),
    rhythm: v.pipe(
      v.optional(StudyRhythmVo),
      v.description('Ритм занятий; период короче порога — нет'),
    ),
  }),
  v.description('Итоги учёбы человека'),
);
export type UserStudySummary = v.InferOutput<typeof UserStudySummaryVo>;

/** Сводка «Учёба» человека: участия в потоках и итоги. */
export const UserStudyVo = v.pipe(
  v.object({
    streams: v.pipe(
      v.array(UserStudyRowVo),
      v.description(
        'Участия человека: живые первыми, затем свежие сверху; заявки и отклонённые не входят',
      ),
    ),
    summary: v.pipe(
      v.optional(UserStudySummaryVo),
      v.description('Итоги; участий нет — нет'),
    ),
  }),
  v.description('Сводка учёбы человека'),
);
export type UserStudy = v.InferOutput<typeof UserStudyVo>;
