import { F } from 'dmg-core';
import * as v from 'valibot';

/** Использование курса для авторства: что уже сделано по программе курса. */
export const CourseUsageVo = v.pipe(
  v.object({
    steps: F.int('Шагов в программе курса: сумма шагов снимков его модулей'),
    streams: F.int('Проведённых потоков по модулям курса (набор не считается)'),
    schools: F.int('Различных школ проведённых потоков'),
    mentors: F.int('Различных менторов проведённых потоков'),
  }),
  v.description('Использование курса'),
);
export type CourseUsage = v.InferOutput<typeof CourseUsageVo>;
