import {
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  GetStudentProgressUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  ProgramCurrentStep,
  ProgramStaleResult,
  ProgramStepProgress,
} from '../shared/program-data';
import {
  LESSON_INTERFACES,
  LESSON_MODULES,
  LESSON_PATTERNS,
  PROGRAM_STREAM,
  PROJECT_INTRO,
  PROJECT_PATTERNS,
  PROJECT_TITLE,
  STEP_INTERFACES,
  STEP_PATTERNS,
} from '../shared/program-examples';
import { ProgramStepScreenDef } from './program-step.screen';
import { StreamProgramScreenDef } from './stream-program.screen';

/**
 * Экран «шаг завершён» (Р3-5): уровень и адрес — в параметрах, итог считается
 * заново по дереву прогресса, поэтому старое открытие идемпотентно. Уровень
 * сверяется с деревом: расхождение — `stale`, итог не показывается. Аудитория —
 * `canManage` и запись студента (Р3-2). `next` — текущий шаг живой записи.
 */
export const StepDoneScreenDef = ScreenDef.define({
  name: 'stepDone',
  label: 'Шаг завершён',
  description:
    'Итог завершения шага: три уровня — урок (имя урока, прогресс модуля и проекта), проект (имя проекта, прогресс модуля), программа (только прогресс модуля); названия и прогресс урока и проекта — в данных, у программы их нет. Данные — `contentSnapshot` из `GetStreamUcDef` и дерево `GetStudentProgressUcDef`; аудитория — `canManage` и запись `GetStudentInStreamUcDef`. Уровень и адрес завершённого — в параметрах; уровень сверяется с деревом: если урок или проект пройден не целиком, а у программы есть текущий шаг, — `stale` вместо итога. `next` — текущий шаг живой записи: он есть у урока и проекта, нет у программы, у закрытой записи и когда программа пройдена; поэтому «Начать следующий…» скрыта, а повторное открытие по старой ссылке идемпотентно.',
  hint: 'Что закончилось: урок, проект или программа',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    level: v.pipe(
      v.picklist(['lesson', 'project', 'program'], 'уровня завершения'),
      v.description(
        'Что закончилось: последний шаг урока, проекта или всего модуля',
      ),
    ),
    projectId: F.uuid('проекта'),
    lessonId: F.uuid('урока'),
  }),
  reads: [GetStreamUcDef, GetStudentInStreamUcDef, GetStudentProgressUcDef],
  data: v.object({
    stale: v.optional(ProgramStaleResult),
    done: v.optional(
      v.pipe(
        v.object({
          level: v.pipe(
            v.picklist(['lesson', 'project', 'program'], 'уровня завершения'),
            v.description('Что закончилось: урок, проект или программа'),
          ),
          title: v.optional(
            v.pipe(
              v.string(),
              v.description(
                'Название завершённого урока или проекта; у программы его нет',
              ),
            ),
          ),
          module: v.pipe(
            ProgramStepProgress,
            v.description('Прогресс по модулю целиком'),
          ),
          project: v.optional(
            v.pipe(
              ProgramStepProgress,
              v.description(
                'Прогресс по проекту — только на уровне урока: проект позади',
              ),
            ),
          ),
          next: v.optional(
            v.pipe(
              ProgramCurrentStep,
              v.description(
                'Текущий шаг живой записи; нет — программа пройдена или запись закрыта',
              ),
            ),
          ),
        }),
        v.description(
          'Итог завершения; нет — адрес не из снимка или аудитория не студент',
        ),
      ),
    ),
  }),
  actions: {
    nextLesson: {
      label: '▶️ Начать следующий урок',
      description: 'Текущий шаг студента по дереву прогресса — урок закончен.',
      hint: 'Перейти к следующему уроку модуля',
      to: (): readonly AnyScreenDef[] => [ProgramStepScreenDef],
    },
    nextProject: {
      label: '▶️ Начать следующий проект',
      description:
        'Текущий шаг студента по дереву прогресса — проект закончен.',
      hint: 'Перейти к следующему проекту модуля',
      to: (): readonly AnyScreenDef[] => [ProgramStepScreenDef],
    },
    toProgram: {
      label: '📖 К программе',
      description: 'Программа модуля — проекты потока списком.',
      hint: 'К списку проектов модуля',
      to: (): readonly AnyScreenDef[] => [StreamProgramScreenDef],
    },
  },
  examples: {
    lesson: {
      label: 'Урок завершён',
      description:
        'Студент закончил последний шаг урока: название урока, прогресс модуля и проекта, следующий шаг.',
      params: {
        streamId: PROGRAM_STREAM,
        level: 'lesson',
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
      },
      data: {
        done: {
          level: 'lesson',
          title: 'Модули и компоненты',
          module: { completed: 3, total: 5 },
          project: { completed: 3, total: 4 },
          next: {
            projectId: PROJECT_INTRO,
            lessonId: LESSON_INTERFACES,
            stepId: STEP_INTERFACES,
          },
        },
      },
    },
    project: {
      label: 'Проект завершён',
      description:
        'Студент закончил последний шаг проекта: название проекта, прогресс модуля и следующий шаг, прогресса проекта нет.',
      params: {
        streamId: PROGRAM_STREAM,
        level: 'project',
        projectId: PROJECT_INTRO,
        lessonId: LESSON_INTERFACES,
      },
      data: {
        done: {
          level: 'project',
          title: PROJECT_TITLE,
          module: { completed: 4, total: 5 },
          next: {
            projectId: PROJECT_PATTERNS,
            lessonId: LESSON_PATTERNS,
            stepId: STEP_PATTERNS,
          },
        },
      },
    },
    program: {
      label: 'Программа пройдена',
      description:
        'Студент закончил последний шаг модуля: прогресс модуля целиком, без названия и следующего шага.',
      params: {
        streamId: PROGRAM_STREAM,
        level: 'program',
        projectId: PROJECT_PATTERNS,
        lessonId: LESSON_INTERFACES,
      },
      data: { done: { level: 'program', module: { completed: 5, total: 5 } } },
    },
    stale: {
      label: 'Итог устарел',
      description:
        'Старая ссылка или повторная запись: уровень завершения не сходится с деревом прогресса — итог не показывается, остаётся «К программе».',
      params: {
        streamId: PROGRAM_STREAM,
        level: 'program',
        projectId: PROJECT_PATTERNS,
        lessonId: LESSON_INTERFACES,
      },
      data: { stale: true },
    },
    missing: {
      label: 'Данных нет',
      description:
        'Не студент потока или адрес не из снимка: итога нет, остаётся «К программе».',
      params: {
        streamId: PROGRAM_STREAM,
        level: 'lesson',
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
      },
      data: {},
    },
  },
});
