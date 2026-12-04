import {
  GetStreamLessonStepsUcDef,
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  GetStudentProgressUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  ProgramCrumbs,
  ProgramCurrentStep,
  ProgramLevelFields,
  ProgramOpenStepRow,
  ProgramStepRow,
} from '../shared/program-data';
import {
  LESSON_INTERFACES,
  LESSON_MODULES,
  LESSON_PLACE,
  LESSON_TITLE,
  PROGRAM_STREAM,
  PROJECT_CRUMB,
  PROJECT_INTRO,
  PROJECT_TITLE,
  STEP_CONTRACT,
  STEP_LAYERS,
} from '../shared/program-examples';
import { ProgramStepScreenDef } from './program-step.screen';
import { StreamProgramScreenDef } from './stream-program.screen';

/**
 * Урок программы: шаги урока списком и кнопками доступных шагов, место в
 * проекте и листание уроков. Заголовки шагов — из `GetStreamLessonStepsUcDef`
 * (гостю UC отказывает), статусы — из дерева (DOM-18); закрытый шаг не
 * открывается. Живой записи — ещё «К текущему шагу» (Р3-2).
 */
export const ProgramLessonScreenDef = ScreenDef.define({
  name: 'programLesson',
  label: 'Урок программы',
  description:
    'Урок программы: шаги урока со статусами и кнопками доступных шагов, место урока в проекте и листание уроков. Данные — `contentSnapshot` из `GetStreamUcDef`, заголовки шагов — `GetStreamLessonStepsUcDef`, прогресс — `GetStudentProgressUcDef`; аудитория — `canManage` и запись `GetStudentInStreamUcDef`. Видимость: ментор потока видит все тела шагов; студент с записью — статусы и доступные тела; остальные — только заголовки. Живому студенту — ещё «К текущему шагу», если текущий шаг дерева есть.',
  hint: 'Урок модуля: его шаги по порядку и соседние уроки',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    projectId: F.uuid('проекта'),
    lessonId: F.uuid('урока'),
  }),
  reads: [
    GetStreamUcDef,
    GetStudentInStreamUcDef,
    GetStudentProgressUcDef,
    GetStreamLessonStepsUcDef,
  ],
  data: v.object({
    lesson: v.optional(
      v.pipe(
        v.object({
          crumbs: ProgramCrumbs,
          title: ProgramLevelFields.title,
          place: ProgramLevelFields.place,
          steps: v.pipe(
            v.array(ProgramStepRow),
            v.description('Шаги урока — строки списка'),
          ),
          openSteps: v.pipe(
            v.array(ProgramOpenStepRow),
            v.description(
              'Шаги, в которые можно войти, — кнопки перехода; у гостя пусто',
            ),
          ),
        }),
        v.description(
          'Урок программы; нет — урока нет в снимке потока или он недоступен',
        ),
      ),
    ),
    currentStep: v.optional(
      v.pipe(
        ProgramCurrentStep,
        v.description(
          'Текущий шаг живой записи; нет — программа пройдена или аудитория не студент',
        ),
      ),
    ),
  }),
  actions: {
    openStep: {
      label: 'Открыть шаг',
      description: 'Открывает шаг урока — карточку с телом шага.',
      hint: 'Выбери шаг — внутри его тело',
      input: v.object({ stepId: F.uuid('шага') }),
      row: { list: 'lesson.openSteps', key: 'stepId', label: 'label' },
      to: (): readonly AnyScreenDef[] => [ProgramStepScreenDef],
    },
    toCurrent: {
      label: '▶️ К текущему шагу',
      description:
        'Текущий шаг студента по дереву прогресса — карточка шага, с которого он продолжит.',
      hint: 'Продолжить с шага, на котором остановился',
      to: (): readonly AnyScreenDef[] => [ProgramStepScreenDef],
    },
    prev: {
      label: '◀️ Пред. урок',
      description: 'Предыдущий урок проекта.',
      hint: 'Соседний урок проекта — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ProgramLessonScreenDef],
    },
    next: {
      label: 'След. урок ▶️',
      description: 'Следующий урок проекта.',
      hint: 'Соседний урок проекта — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ProgramLessonScreenDef],
    },
    toProgram: {
      label: '📖 К программе',
      description: 'Программа модуля — проекты потока списком.',
      hint: 'К списку проектов модуля',
      to: (): readonly AnyScreenDef[] => [StreamProgramScreenDef],
    },
  },
  examples: {
    mentor: {
      label: 'Ментор потока',
      description:
        'Права управления: все шаги урока открыты, заголовки — из снимка потока, статусов нет.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
      },
      data: {
        lesson: {
          crumbs: [PROJECT_CRUMB],
          title: LESSON_TITLE,
          place: LESSON_PLACE,
          steps: [
            { stepId: STEP_LAYERS, title: 'Слои приложения' },
            { stepId: STEP_CONTRACT, title: 'Контракт модуля' },
          ],
          openSteps: [
            { stepId: STEP_LAYERS, label: '1. Слои приложения' },
            { stepId: STEP_CONTRACT, label: '2. Контракт модуля' },
          ],
        },
      },
    },
    student: {
      label: 'Студент потока',
      description:
        'Живая запись: пройденный и текущий шаги — кнопками, есть шаг «К текущему шагу».',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
      },
      data: {
        lesson: {
          crumbs: [PROJECT_CRUMB],
          title: LESSON_TITLE,
          place: LESSON_PLACE,
          steps: [
            {
              stepId: STEP_LAYERS,
              title: 'Слои приложения',
              status: 'completed',
            },
            {
              stepId: STEP_CONTRACT,
              title: 'Контракт модуля',
              status: 'current',
            },
          ],
          openSteps: [
            { stepId: STEP_LAYERS, label: '1. Слои приложения' },
            { stepId: STEP_CONTRACT, label: '2. Контракт модуля' },
          ],
        },
        currentStep: {
          projectId: PROJECT_INTRO,
          lessonId: LESSON_MODULES,
          stepId: STEP_CONTRACT,
        },
      },
    },
    guest: {
      label: 'Гость',
      description:
        'Ни права управления, ни живой записи: шаги идут «Шаг N» без кнопок — заголовки шагов гостю недоступны.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_INTERFACES,
      },
      data: {
        lesson: {
          crumbs: [
            {
              level: 'project',
              title: PROJECT_TITLE,
              position: { index: 0, total: 2 },
            },
          ],
          title: 'Интерфейсы',
          place: { position: { index: 1, total: 2 }, prevId: LESSON_MODULES },
          steps: [{ stepId: STEP_CONTRACT }],
          openSteps: [],
        },
      },
    },
  },
});
