import {
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
  GetStepsByLessonsUcDef,
} from '@u7-scl/domain/course/contract';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  BrowseItemId,
  CardFields,
  LessonRow,
  PlaceFields,
} from '../shared/browse-data';
import { LessonCardScreenDef } from './lesson-card.screen';

const FULLSTACK = '5a1c9f2e-8b47-4c61-9d30-7e2b4a6c1f01';
const JS_BASICS = '6b2d0a3f-9c58-4d72-8e41-b3c5d7f92a10';
const INTRO = '7c3e1b4a-ad69-4e83-9f52-c4d6e8a03b20';
const TYPES = '7c3e1b4a-ad69-4e83-9f52-c4d6e8a03b21';
const ENVIRONMENT = '8d4f2c5b-be70-4f94-8063-d5e7f9b14c30';
const FIRST_PROGRAM = '8d4f2c5b-be70-4f94-8063-d5e7f9b14c31';
const REMOVED = '8d4f2c5b-be70-4f94-8063-d5e7f9b14c39';

/**
 * Карточка проекта: уроки проекта и листание проектов модуля. Проекта нет
 * в снимке модуля — данных карточки нет: адрес пришёл от контента до правки.
 */
export const ProjectCardScreenDef = ScreenDef.define({
  name: 'projectCard',
  label: 'Карточка проекта',
  description:
    'Проект модуля: уроки проекта, позиция проекта в модуле и листание проектов.',
  hint: 'Проект модуля: уроки проекта по порядку',
  params: v.strictObject({
    courseId: BrowseItemId('Курс'),
    moduleId: BrowseItemId('Модуль'),
    projectId: BrowseItemId('Проект'),
  }),
  reads: [
    GetCourseUcDef,
    GetModuleUcDef,
    GetModuleSnapshotUcDef,
    GetStepsByLessonsUcDef,
  ],
  data: v.object({
    project: v.optional(
      v.pipe(
        v.object({
          ...CardFields,
          ...PlaceFields,
          lessons: v.pipe(
            v.array(LessonRow),
            v.description('Уроки проекта — строки карточки и кнопки перехода'),
          ),
        }),
        v.description(
          'Проект модуля; нет — проект не найден в снимке или недоступен',
        ),
      ),
    ),
  }),
  actions: {
    openLesson: {
      label: 'Открыть урок',
      description: 'Открывает урок проекта — карточку с шагами.',
      hint: 'Выбери урок — внутри шаги урока',
      input: v.object({ lessonId: BrowseItemId('Урок') }),
      row: { list: 'project.lessons', key: 'lessonId', label: 'label' },
      to: (): readonly AnyScreenDef[] => [LessonCardScreenDef],
    },
    prev: {
      label: '◀️ Пред. проект',
      description: 'Предыдущий проект модуля.',
      hint: 'Соседний проект модуля — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ProjectCardScreenDef],
    },
    next: {
      label: 'След. проект ▶️',
      description: 'Следующий проект модуля.',
      hint: 'Соседний проект модуля — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ProjectCardScreenDef],
    },
  },
  examples: {
    project: {
      label: 'Проект с уроками',
      description: 'Первый из двух проектов модуля: два урока.',
      params: { courseId: FULLSTACK, moduleId: JS_BASICS, projectId: INTRO },
      data: {
        project: {
          crumbs: [
            { level: 'course', title: 'Fullstack JavaScript' },
            { level: 'stage', title: 'Синтаксис' },
            { level: 'module', title: 'JavaScript Основы' },
          ],
          title: 'Введение в JS',
          position: { index: 0, total: 2 },
          nextId: TYPES,
          lessons: [
            {
              number: 1,
              title: 'Настройка окружения',
              label: '1. Настройка окружения',
              childCount: 2,
              lessonId: ENVIRONMENT,
            },
            {
              number: 2,
              title: 'Первая программа',
              label: '2. Первая программа',
              childCount: 1,
              lessonId: FIRST_PROGRAM,
            },
          ],
        },
      },
    },
    missing: {
      label: 'Проекта нет',
      description:
        'Проект убрали из модуля после выдачи ссылки — карточки нет.',
      params: { courseId: FULLSTACK, moduleId: JS_BASICS, projectId: REMOVED },
      data: {},
    },
  },
});
