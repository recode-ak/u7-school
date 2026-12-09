import { F } from 'dmg-core';
import * as v from 'valibot';
import { StudyRowVo } from './study-data';

/** Строк потоков в окне «Учёба»; остальные — числом «ещё N». */
export const STUDY_WINDOW_ROWS_SHOWN = 10;

/**
 * Участие в потоке в окне «Учёба»: исход как на карточке плюс даты, шаги и
 * время. Доли пройденного, идентификатора записи и потока нет: окно показывает факты.
 */
export const StudyWindowRowVo = v.object({
  ...StudyRowVo.entries,
  enrolledAt: F.timestamp('зачисления'),
  endedAt: v.pipe(
    v.optional(F.timestamp('конца участия')),
    v.description(
      'Выпуск; живое участие и ушедший — нет: дата ухода не хранится',
    ),
  ),
  steps: v.pipe(
    v.optional(
      v.object({
        completed: F.int('Пройдено шагов'),
        total: F.int('Шагов в программе потока'),
      }),
    ),
    v.description('Шаги потока: пройдено из всего; поток не найден — нет'),
  ),
  studyMs: v.pipe(
    v.optional(F.int('Время на шагах в занятиях, мс')),
    v.description('Время на шагах; нет шагов со временем — нет'),
  ),
});

/** Участие в потоке в окне «Учёба». */
export type StudyWindowRowVo = v.InferOutput<typeof StudyWindowRowVo>;

/** Ритм занятий по неделям школы — как отдаёт домен. */
export const StudyRhythmDataVo = v.object({
  periodWeeks: F.int('Недель периода учёбы'),
  activeWeeks: F.int('Недель периода с занятиями'),
  longestStreak: F.int('Длиннейшая серия недель с занятиями'),
});

/** Ритм занятий в окне «Учёба». */
export type StudyRhythmDataVo = v.InferOutput<typeof StudyRhythmDataVo>;
