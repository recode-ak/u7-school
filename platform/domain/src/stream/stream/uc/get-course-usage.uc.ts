import {
  CourseErrors,
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
} from '@u7-scl/domain/course/contract';
import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { CourseUsageVo } from '../../course-usage.types';
import { StreamArDef } from '../stream.ar';

/**
 * Использование курса — для экрана авторства: сколько шагов в программе,
 * сколько проведено потоков, у скольких школ и менторов. Читает любой
 * (`allowAll`): числа не зависят от субъекта. Курс и снимки модулей читает
 * `course` после Policy; сборка — `CourseUsageDqs`.
 */
export const GetCourseUsageUcDef = UseCaseDef.define({
  name: 'getCourseUsage',
  label: 'Использование курса',
  description:
    'Шаги программы курса и проведённые потоки по его модулям (набор не считается): число потоков, различных школ и менторов. «Модулей» нет — их число экран берёт из списка курсов.',
  type: 'query',
  aggregate: StreamArDef,
  callers: ['user', 'guest'],
  // visible: true — в Ф4 profile-cards, когда экран авторства станет вызывать UC (UI-11)
  visible: false,
  policy: allowAll,
  calls: [GetCourseUcDef, GetModuleSnapshotUcDef],
  input: v.object({ courseId: F.uuid('курса') }),
  output: CourseUsageVo,
  errors: [CourseErrors.NOT_FOUND],
});
