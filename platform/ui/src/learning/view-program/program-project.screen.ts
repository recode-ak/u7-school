import {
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
  ProgramLessonRow,
  ProgramLevelFields,
} from '../shared/program-data';
import {
  LESSON_INTERFACES,
  LESSON_MODULES,
  PROGRAM_STREAM,
  PROJECT_INTRO,
  PROJECT_PATTERNS,
  PROJECT_PLACE,
  PROJECT_TITLE,
  STEP_LAYERS,
} from '../shared/program-examples';
import { ProgramLessonScreenDef } from './program-lesson.screen';
import { ProgramStepScreenDef } from './program-step.screen';
import { StreamProgramScreenDef } from './stream-program.screen';

/** Уроки проекта для ментора и гостя: число шагов, статусов нет. */
const COUNTED_LESSONS = [
  {
    lessonId: LESSON_MODULES,
    title: 'Модули и компоненты',
    label: '1. Модули и компоненты',
    meta: '(2 шага)',
  },
  {
    lessonId: LESSON_INTERFACES,
    title: 'Интерфейсы',
    label: '2. Интерфейсы',
    meta: '(1 шаг)',
  },
];

/**
 * Карточка проекта программы: уроки проекта и листание проектов модуля.
 * Аудитория — как на корне программы (DOM-18): ментору и гостю строки идут с
 * числом шагов, студенту — со статусами и прогрессом из дерева
 * `GetStudentProgressUcDef`. Проекта нет в снимке потока — данных карточки
 * нет: адрес пришёл от контента до правки; живой записи остаётся «К текущему
 * шагу» — он ведёт на шаг из дерева, даже если тот в другом проекте.
 */
export const ProgramProjectScreenDef = ScreenDef.define({
  name: 'programProject',
  label: 'Проект программы',
  description:
    'Проект программы: уроки проекта со статусами или числом шагов, место проекта в модуле и листание проектов. Данные — `contentSnapshot` из `GetStreamUcDef`, дерево `GetStudentProgressUcDef`; аудитория — `canManage` и запись `GetStudentInStreamUcDef`. Видимость: ментор потока видит все тела шагов; студент с записью — статусы и доступные тела; остальные — только заголовки. Живому студенту — ещё «К текущему шагу», если текущий шаг дерева есть.',
  hint: 'Проект модуля: уроки по порядку и соседние проекты',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    projectId: F.uuid('проекта'),
  }),
  reads: [GetStreamUcDef, GetStudentInStreamUcDef, GetStudentProgressUcDef],
  data: v.object({
    project: v.optional(
      v.pipe(
        v.object({
          crumbs: ProgramCrumbs,
          title: ProgramLevelFields.title,
          place: ProgramLevelFields.place,
          lessons: v.pipe(
            v.array(ProgramLessonRow),
            v.description('Уроки проекта — строки списка и кнопки перехода'),
          ),
        }),
        v.description(
          'Проект программы; нет — проекта нет в снимке потока или он недоступен',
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
    openLesson: {
      label: 'Открыть урок',
      description: 'Открывает урок проекта — шаги урока.',
      hint: 'Выбери урок — внутри шаги',
      input: v.object({ lessonId: F.uuid('урока') }),
      row: { list: 'project.lessons', key: 'lessonId', label: 'label' },
      to: (): readonly AnyScreenDef[] => [ProgramLessonScreenDef],
    },
    toCurrent: {
      label: '▶️ К текущему шагу',
      description:
        'Текущий шаг студента по дереву прогресса — карточка шага, с которого он продолжит.',
      hint: 'Продолжить с шага, на котором остановился',
      to: (): readonly AnyScreenDef[] => [ProgramStepScreenDef],
    },
    prev: {
      label: '◀️ Пред. проект',
      description: 'Предыдущий проект модуля.',
      hint: 'Соседний проект модуля — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ProgramProjectScreenDef],
    },
    next: {
      label: 'След. проект ▶️',
      description: 'Следующий проект модуля.',
      hint: 'Соседний проект модуля — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ProgramProjectScreenDef],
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
        'Права управления: уроки проекта снимка с числом шагов, статусов нет.',
      params: { streamId: PROGRAM_STREAM, projectId: PROJECT_INTRO },
      data: {
        project: {
          crumbs: [],
          title: PROJECT_TITLE,
          place: PROJECT_PLACE,
          lessons: COUNTED_LESSONS,
        },
      },
    },
    student: {
      label: 'Студент потока',
      description:
        'Живая запись: у уроков статус дерева прогресса и пройденные шаги из общего числа, есть шаг «К текущему шагу».',
      params: { streamId: PROGRAM_STREAM, projectId: PROJECT_INTRO },
      data: {
        project: {
          crumbs: [],
          title: PROJECT_TITLE,
          place: PROJECT_PLACE,
          lessons: [
            {
              lessonId: LESSON_MODULES,
              title: 'Модули и компоненты',
              label: '1. Модули и компоненты (1/2)',
              status: 'current',
            },
            {
              lessonId: LESSON_INTERFACES,
              title: 'Интерфейсы',
              label: '2. Интерфейсы (0/1)',
              status: 'locked',
            },
          ],
        },
        currentStep: {
          projectId: PROJECT_INTRO,
          lessonId: LESSON_MODULES,
          stepId: STEP_LAYERS,
        },
      },
    },
    missing: {
      label: 'Проекта нет',
      description:
        'Проект убрали из потока после выдачи ссылки — карточки нет.',
      params: { streamId: PROGRAM_STREAM, projectId: PROJECT_PATTERNS },
      data: {},
    },
  },
});
