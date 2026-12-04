import {
  GetActiveStudentUcDef,
  GetStreamLessonStepsUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  ProgramCrumbs,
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
 * Карточка урока программы: шаги урока списком и кнопками доступных шагов.
 * Заголовки шагов — из `GetStreamLessonStepsUcDef`: ментору и студенту он
 * отвечает, гостю политика `canReadContent` отказывает, поэтому гость видит
 * «Шаг N» и UC не зовётся. Студенту кнопками идут только пройденные и текущий
 * шаги — тело закрытого шага не читается вовсе; статусы — из дерева
 * `GetStudentProgressUcDef` (DOM-18).
 */
export const ProgramLessonScreenDef = ScreenDef.define({
  name: 'programLesson',
  label: 'Урок программы',
  description:
    'Урок программы: шаги урока со статусами и кнопками доступных шагов, место урока в проекте и листание уроков. Данные — `contentSnapshot` из `GetStreamUcDef`, заголовки шагов — `GetStreamLessonStepsUcDef`, прогресс — `GetStudentProgressUcDef`; аудитория — `canManage` и живая запись `GetActiveStudentUcDef`. Видимость: ментор потока видит все тела шагов; студент с записью — статусы и доступные тела; остальные — только заголовки.',
  hint: 'Урок модуля: его шаги по порядку и соседние уроки',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    projectId: F.uuid('проекта'),
    lessonId: F.uuid('урока'),
  }),
  reads: [
    GetStreamUcDef,
    GetActiveStudentUcDef,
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
        'Живая запись: пройденный и текущий шаги — кнопками, закрытый — строкой со значком 🔒.',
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
              status: 'locked',
            },
          ],
          openSteps: [{ stepId: STEP_LAYERS, label: '1. Слои приложения' }],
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
