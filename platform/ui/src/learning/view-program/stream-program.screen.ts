import {
  GetActiveStudentUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamCardScreenDef } from '../../streams/view-stream/stream-card.screen';
import { ProgramProjectRow } from '../shared/program-data';
import {
  PROGRAM_STREAM,
  PROJECT_DATA,
  PROJECT_INTRO,
  PROJECT_PATTERNS,
} from '../shared/program-examples';
import { ProgramProjectScreenDef } from './program-project.screen';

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
 * Проекты — снимок потока (`contentSnapshot` из `GetStreamUcDef`); аудитория —
 * право управления (`canManage`) и живая запись (`GetActiveStudentUcDef`):
 * ментору и гостю строки идут с числом уроков, студенту — со статусами и
 * прогрессом из дерева `GetStudentProgressUcDef` (DOM-18). Пустой снимок —
 * «Программа пока не загружена».
 */
export const StreamProgramScreenDef = ScreenDef.define({
  name: 'streamProgram',
  label: '📖 Программа модуля',
  description:
    'Проекты модуля потока списком: ментору и гостю — число уроков, студенту — статусы и прогресс. Данные — `contentSnapshot` из `GetStreamUcDef` и дерево `GetStudentProgressUcDef`; аудитория — `canManage` из `GetStreamUcDef` и живая запись `GetActiveStudentUcDef`.',
  hint: 'Что учат в этом потоке: проекты и уроки модуля',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [GetStreamUcDef, GetActiveStudentUcDef, GetStudentProgressUcDef],
  data: v.object({
    projects: v.pipe(
      v.array(ProgramProjectRow),
      v.description('Проекты модуля — строки списка и кнопки перехода'),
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
        'Живая запись: у проектов статус дерева прогресса и пройденные уроки из общего числа.',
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
