import {
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  GetStudentProgressUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamCardScreenDef } from '../../streams/view-stream/stream-card.screen';
import { ProgramCurrentStep, ProgramProjectRow } from '../shared/program-data';
import {
  LESSON_MODULES,
  PROGRAM_STREAM,
  PROJECT_DATA,
  PROJECT_INTRO,
  PROJECT_PATTERNS,
  STEP_CONTRACT,
} from '../shared/program-examples';
import { ProgramProjectScreenDef } from './program-project.screen';
import { ProgramStepScreenDef } from './program-step.screen';

/** Строки проектов для ментора и гостя: число уроков, статусов нет. */
const COUNTED_PROJECTS = [
  {
    projectId: PROJECT_INTRO,
    title: 'Введение в архитектуру',
    label: '1. Введение в архитектуру',
    meta: '(2 урока)',
  },
  {
    projectId: PROJECT_PATTERNS,
    title: 'Паттерны проектирования',
    label: '2. Паттерны проектирования',
    meta: '(1 урок)',
  },
];

/**
 * Программа модуля (D-72): проекты потока по порядку и переход в проект.
 * Ментору и гостю — число уроков, студенту — статусы и прогресс из дерева
 * (DOM-18); живой записи — шаг «К текущему шагу». Аудитория — `canManage` и
 * запись студента (Р3-2). Пустой снимок — «Программа пока не загружена».
 */
export const StreamProgramScreenDef = ScreenDef.define({
  name: 'streamProgram',
  label: '📖 Программа модуля',
  description:
    'Проекты модуля потока списком: ментору и гостю — число уроков, студенту — статусы и прогресс. Данные — `contentSnapshot` из `GetStreamUcDef` и дерево `GetStudentProgressUcDef`; аудитория — `canManage` из `GetStreamUcDef` и запись `GetStudentInStreamUcDef`. Живому студенту — ещё «К текущему шагу», если текущий шаг дерева есть.',
  hint: 'Что учат в этом потоке: проекты и уроки модуля',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [GetStreamUcDef, GetStudentInStreamUcDef, GetStudentProgressUcDef],
  data: v.object({
    projects: v.pipe(
      v.array(ProgramProjectRow),
      v.description('Проекты модуля — строки списка и кнопки перехода'),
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
    openProject: {
      label: 'Открыть проект',
      description: 'Открывает проект программы — уроки проекта.',
      hint: 'Выбери проект — внутри уроки',
      input: v.object({ projectId: F.uuid('проекта') }),
      row: { list: 'projects', key: 'projectId', label: 'label' },
      to: (): readonly AnyScreenDef[] => [ProgramProjectScreenDef],
    },
    toCurrent: {
      label: '▶️ К текущему шагу',
      description:
        'Текущий шаг студента по дереву прогресса — карточка шага, с которого он продолжит.',
      hint: 'Продолжить с шага, на котором остановился',
      to: (): readonly AnyScreenDef[] => [ProgramStepScreenDef],
    },
    toStream: {
      label: '⬅️ К потоку',
      description:
        'Возврат в карточку потока — для входа по ссылке, когда пути назад нет.',
      hint: 'Вернуться к карточке потока',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
  },
  examples: {
    mentor: {
      label: 'Ментор потока',
      description:
        'Права управления: проекты снимка с числом уроков, статусов нет.',
      params: { streamId: PROGRAM_STREAM },
      data: { projects: COUNTED_PROJECTS },
    },
    student: {
      label: 'Студент потока',
      description:
        'Живая запись: у проектов статус дерева прогресса и пройденные уроки из общего числа, есть шаг «К текущему шагу».',
      params: { streamId: PROGRAM_STREAM },
      data: {
        projects: [
          {
            projectId: PROJECT_INTRO,
            title: 'Введение в архитектуру',
            label: '1. Введение в архитектуру (1/2)',
            status: 'current',
          },
          {
            projectId: PROJECT_PATTERNS,
            title: 'Паттерны проектирования',
            label: '2. Паттерны проектирования (0/1)',
            status: 'locked',
          },
        ],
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
        'Ни права управления, ни живой записи: проекты как у ментора, без статусов и прогресса.',
      params: { streamId: PROGRAM_STREAM },
      data: { projects: COUNTED_PROJECTS },
    },
    empty: {
      label: 'Пустая программа',
      description:
        'Снимок контента пуст — проектов нет, представление показывает заглушку.',
      params: { streamId: PROGRAM_STREAM },
      data: { projects: [] },
    },
    longTitles: {
      label: 'Длинные названия',
      description:
        'Худший случай подписей: названия проектов длиннее предела подписи кнопки — строки идут целиком, подписи обрезаны.',
      params: { streamId: PROGRAM_STREAM },
      data: {
        projects: [
          {
            projectId: PROJECT_INTRO,
            title: 'Введение в архитектуру: от первых модулей до продакшена',
            label: '1. Введение в архитектуру: от первых...',
            meta: '(2 урока)',
          },
          {
            projectId: PROJECT_DATA,
            title: 'Паттерны проектирования и границы ответственности слоёв',
            label: '2. Паттерны проектирования и границы...',
            meta: '(3 урока)',
          },
          {
            projectId: PROJECT_PATTERNS,
            title: 'Работа с данными: хранилища, миграции и согласованность',
            label: '3. Работа с данными: хранилища...',
            meta: '(1 урок)',
          },
        ],
      },
    },
  },
});
