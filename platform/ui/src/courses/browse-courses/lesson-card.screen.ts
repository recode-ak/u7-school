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
  PlaceFields,
  StepRow,
} from '../shared/browse-data';

const FULLSTACK = '5a1c9f2e-8b47-4c61-9d30-7e2b4a6c1f01';
const JS_BASICS = '6b2d0a3f-9c58-4d72-8e41-b3c5d7f92a10';
const INTRO = '7c3e1b4a-ad69-4e83-9f52-c4d6e8a03b20';
const ENVIRONMENT = '8d4f2c5b-be70-4f94-8063-d5e7f9b14c30';
const FIRST_PROGRAM = '8d4f2c5b-be70-4f94-8063-d5e7f9b14c31';
const REMOVED = '8d4f2c5b-be70-4f94-8063-d5e7f9b14c39';

/**
 * Карточка урока: шаги урока со значком статуса и листание уроков проекта.
 * Шаг кнопкой не открывается — шаги только заголовками. Урока нет в
 * проекте — данных карточки нет: адрес пришёл от контента до правки.
 */
export const LessonCardScreenDef = ScreenDef.define({
  name: 'lessonCard',
  label: 'Карточка урока',
  description:
    'Урок проекта: шаги урока со статусом, позиция урока в проекте и листание уроков.',
  hint: 'Урок проекта: его шаги по порядку, внутрь шага не заходим',
  params: v.strictObject({
    courseId: BrowseItemId('Курс'),
    moduleId: BrowseItemId('Модуль'),
    projectId: BrowseItemId('Проект'),
    lessonId: BrowseItemId('Урок'),
  }),
  reads: [
    GetCourseUcDef,
    GetModuleUcDef,
    GetModuleSnapshotUcDef,
    GetStepsByLessonsUcDef,
  ],
  data: v.object({
    lesson: v.optional(
      v.pipe(
        v.object({
          ...CardFields,
          ...PlaceFields,
          steps: v.pipe(
            v.array(StepRow),
            v.description('Шаги урока в порядке прохождения'),
          ),
        }),
        v.description(
          'Урок проекта; нет — урок не найден в проекте или недоступен',
        ),
      ),
    ),
  }),
  actions: {
    prev: {
      label: '◀️ Пред. урок',
      description: 'Предыдущий урок проекта.',
      hint: 'Соседний урок проекта — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [LessonCardScreenDef],
    },
    next: {
      label: 'След. урок ▶️',
      description: 'Следующий урок проекта.',
      hint: 'Соседний урок проекта — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [LessonCardScreenDef],
    },
  },
  examples: {
    lesson: {
      label: 'Урок с шагами',
      description: 'Первый из двух уроков проекта: два опубликованных шага.',
      params: {
        courseId: FULLSTACK,
        moduleId: JS_BASICS,
        projectId: INTRO,
        lessonId: ENVIRONMENT,
      },
      data: {
        lesson: {
          crumbs: [
            { level: 'course', title: 'Fullstack JavaScript' },
            { level: 'stage', title: 'Синтаксис' },
            { level: 'module', title: 'JavaScript Основы' },
            { level: 'project', title: 'Введение в JS' },
          ],
          title: 'Настройка окружения',
          position: { index: 0, total: 2 },
          nextId: FIRST_PROGRAM,
          steps: [
            { title: 'Установка Bun', status: 'published' },
            { title: 'Запуск скрипта', status: 'published' },
          ],
        },
      },
    },
    withDraftStep: {
      label: 'С черновиком',
      description: 'Один шаг — черновик: значок 🚧 у строки шага.',
      params: {
        courseId: FULLSTACK,
        moduleId: JS_BASICS,
        projectId: INTRO,
        lessonId: FIRST_PROGRAM,
      },
      data: {
        lesson: {
          crumbs: [
            { level: 'course', title: 'Fullstack JavaScript' },
            { level: 'stage', title: 'Синтаксис' },
            { level: 'module', title: 'JavaScript Основы' },
            { level: 'project', title: 'Введение в JS' },
          ],
          title: 'Первая программа',
          position: { index: 1, total: 2 },
          prevId: ENVIRONMENT,
          steps: [
            { title: 'Первая программа', status: 'published' },
            { title: 'Разбор ошибок', status: 'draft' },
          ],
        },
      },
    },
    decorated: {
      label: 'Служебные пометки в названиях',
      description:
        'Названия с эмодзи и префиксом уровня: пометки сняты, значки шагов и длинный предок — по правилам крошек и строк.',
      params: {
        courseId: FULLSTACK,
        moduleId: JS_BASICS,
        projectId: INTRO,
        lessonId: ENVIRONMENT,
      },
      data: {
        lesson: {
          crumbs: [
            {
              level: 'course',
              title: 'Fullstack JavaScript: от первых шагов до продакшена',
            },
            { level: 'stage', title: 'Синтаксис' },
            { level: 'module', title: 'JavaScript Основы' },
            { level: 'project', title: 'Введение в JS' },
          ],
          title: 'Настройка окружения',
          position: { index: 0, total: 2 },
          nextId: FIRST_PROGRAM,
          steps: [
            {
              title: '🚧 Шаг 2: Разбор ошибок после запуска первой программы',
              status: 'draft',
            },
            {
              title: '🗄 Шаг 4: Старый подход к запуску скриптов',
              status: 'archived',
            },
            { title: '📦 Установка Bun', status: 'published' },
          ],
        },
      },
    },
    missing: {
      label: 'Урока нет',
      description: 'Урок убрали из проекта после выдачи ссылки — карточки нет.',
      params: {
        courseId: FULLSTACK,
        moduleId: JS_BASICS,
        projectId: INTRO,
        lessonId: REMOVED,
      },
      data: {},
    },
  },
});
