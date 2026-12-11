import {
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  BrowseItemId,
  CardFields,
  PlaceFields,
  ProjectRow,
} from '../shared/browse-data';
import { ProjectCardScreenDef } from './project-card.screen';

const FULLSTACK = '5a1c9f2e-8b47-4c61-9d30-7e2b4a6c1f01';
const JS_BASICS = '6b2d0a3f-9c58-4d72-8e41-b3c5d7f92a10';
const JS_ADVANCED = '6b2d0a3f-9c58-4d72-8e41-b3c5d7f92a11';
const INTRO = '7c3e1b4a-ad69-4e83-9f52-c4d6e8a03b20';
const TYPES = '7c3e1b4a-ad69-4e83-9f52-c4d6e8a03b21';

/**
 * Карточка модуля: проекты модуля и листание модулей области — этапа, где
 * модуль есть, или всей программы курса без этапов. Модуля нет в программе
 * — данных карточки нет: адрес пришёл от контента до правки.
 */
export const ModuleCardScreenDef = ScreenDef.define({
  name: 'moduleCard',
  label: 'Карточка модуля',
  description:
    'Модуль курса: проекты модуля, позиция модуля в области и листание модулей.',
  hint: 'Модуль курса: проекты модуля по порядку',
  params: v.strictObject({
    courseId: BrowseItemId('Курс'),
    moduleId: BrowseItemId('Модуль'),
  }),
  reads: [GetCourseUcDef, GetModuleUcDef, GetModuleSnapshotUcDef],
  data: v.object({
    module: v.optional(
      v.pipe(
        v.object({
          ...CardFields,
          ...PlaceFields,
          projects: v.pipe(
            v.array(ProjectRow),
            v.description('Проекты модуля — строки карточки и кнопки перехода'),
          ),
        }),
        v.description(
          'Модуль курса; нет — модуль не найден в программе или недоступен',
        ),
      ),
    ),
  }),
  actions: {
    openProject: {
      label: 'Открыть проект',
      description: 'Открывает проект модуля — карточку с уроками.',
      hint: 'Выбери проект — внутри уроки',
      input: v.object({ projectId: BrowseItemId('Проект') }),
      row: { list: 'module.projects', key: 'projectId', label: 'label' },
      to: (): readonly AnyScreenDef[] => [ProjectCardScreenDef],
    },
    prev: {
      label: '◀️ Пред. модуль',
      description: 'Предыдущий модуль области.',
      hint: 'Соседний модуль той же области — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ModuleCardScreenDef],
    },
    next: {
      label: 'След. модуль ▶️',
      description: 'Следующий модуль области.',
      hint: 'Соседний модуль той же области — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ModuleCardScreenDef],
    },
  },
  examples: {
    inStage: {
      label: 'Модуль этапа',
      description:
        'Курс с этапами: в крошках этап, позиция — среди модулей этапа.',
      params: { courseId: FULLSTACK, moduleId: JS_BASICS },
      data: {
        module: {
          crumbs: [
            { level: 'course', title: 'Fullstack JavaScript' },
            { level: 'stage', title: 'Синтаксис' },
          ],
          title: 'JavaScript Основы',
          position: { index: 0, total: 2 },
          nextId: JS_ADVANCED,
          projects: [
            {
              number: 1,
              title: 'Введение в JS',
              label: '1. Введение в JS',
              childCount: 2,
              projectId: INTRO,
            },
            {
              number: 2,
              title: 'Базовые типы и операторы',
              label: '2. Базовые типы и операторы',
              childCount: 2,
              projectId: TYPES,
            },
          ],
        },
      },
    },
    noStages: {
      label: 'Модуль программы',
      description:
        'Курс без этапов: в крошках только курс, позиция — по всей программе.',
      params: { courseId: FULLSTACK, moduleId: JS_BASICS },
      data: {
        module: {
          crumbs: [{ level: 'course', title: 'Fullstack JavaScript' }],
          title: 'JavaScript Основы',
          position: { index: 0, total: 2 },
          nextId: JS_ADVANCED,
          projects: [
            {
              number: 1,
              title: 'Введение в JS',
              label: '1. Введение в JS',
              childCount: 2,
              projectId: INTRO,
            },
          ],
        },
      },
    },
    missing: {
      label: 'Модуля нет',
      description:
        'Модуля нет в программе курса — карточки нет, экран говорит об этом.',
      params: { courseId: FULLSTACK, moduleId: TYPES },
      data: {},
    },
  },
});
