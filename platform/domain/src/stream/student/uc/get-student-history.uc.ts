import { allowAll, F, type OutputOf, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamErrors } from '../../stream/stream.errors';
import { StudentArDef } from '../student.ar';
import { StudentErrors } from '../student.errors';
import { StepHistoryEntryVo } from '../student.types';

/**
 * История шагов студента: расчёт — `StudentProgressDqs.buildStepHistory`.
 * Публична (`allowAll`), как прогресс. Запись другого потока — `NOT_FOUND`,
 * а не её история; место шага («Проект · Урок — шаг k/M») несёт `position`.
 */
export const GetStudentHistoryUcDef = UseCaseDef.define({
  name: 'getStudentHistory',
  label: 'История шагов студента',
  description:
    'Шаги студента потока по порядку выдачи: когда выдан и завершён, сколько времени ушло в занятиях, зачтён ли синхронизацией, место в программе. История публична, как прогресс студента.',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['user', 'guest'],
  visible: true,
  policy: allowAll,
  input: v.object({
    streamId: F.uuid('потока'),
    studentId: F.uuid('записи студента'),
  }),
  output: v.pipe(
    v.array(StepHistoryEntryVo),
    v.description('Шаги студента по возрастанию выдачи'),
  ),
  errors: [StudentErrors.NOT_FOUND, StreamErrors.NOT_FOUND],
});

/** История шагов студента. */
export type StudentHistory = OutputOf<typeof GetStudentHistoryUcDef>;
