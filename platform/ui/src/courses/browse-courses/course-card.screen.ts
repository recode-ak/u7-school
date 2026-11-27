import {
  GetCourseUcDef,
  GetModuleSnapshotUcDef,
  GetModuleUcDef,
  ListCoursesUcDef,
} from '@u7-scl/domain/course/contract';
import {
  CreateCourseWishUcDef,
  ListUserWishesUcDef,
  WishErrors,
} from '@u7-scl/domain/wish/contract';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  BrowseItemId,
  CourseChildRow,
  ItemPosition,
  NeighborIds,
  StageNumber,
} from '../shared/browse-data';
import { CourseWishScreenDef } from '../wish-course/course-wish.screen';
import { ModuleCardScreenDef } from './module-card.screen';
import { StageCardScreenDef } from './stage-card.screen';

const FULLSTACK = '5a1c9f2e-8b47-4c61-9d30-7e2b4a6c1f01';
const ALGORITHMS = '5a1c9f2e-8b47-4c61-9d30-7e2b4a6c1f02';
const JS_BASICS = '6b2d0a3f-9c58-4d72-8e41-b3c5d7f92a10';
const JS_ADVANCED = '6b2d0a3f-9c58-4d72-8e41-b3c5d7f92a11';

/** Курс каталога: id для адресов, название, позиция в списке, дети и желание. */
const CourseCard = v.object({
  courseId: BrowseItemId('Курс'),
  title: v.pipe(v.string(), v.description('Название курса')),
  position: v.optional(
    v.pipe(
      ItemPosition,
      v.description(
        'Позиция в опубликованном каталоге; нет — курс открыт по адресу вне списка',
      ),
    ),
  ),
  ...NeighborIds,
  children: v.pipe(
    v.picklist(['stages', 'modules'], 'Что показывает карточка'),
    v.description('Дети карточки: этапы курса или модули всей программы'),
  ),
  stageTitle: v.optional(
    v.pipe(
      v.string(),
      v.description('Заголовок единственного этапа — для крошки'),
    ),
  ),
  childRows: v.pipe(
    v.array(CourseChildRow),
    v.description('Этапы или модули — строки карточки и кнопки перехода'),
  ),
  canWant: v.pipe(
    v.boolean(),
    v.description(
      'Активного желания нет — доступно «Хочу пройти курс», иначе — «Моё желание»',
    ),
  ),
});

/**
 * Карточка курса: этапы курса или модули программы, листание курсов и
 * желание пройти. Курса в каталоге нет — данных карточки нет.
 */
export const CourseCardScreenDef = ScreenDef.define({
  name: 'courseCard',
  label: 'Карточка курса',
  description:
    'Курс каталога: этапы курса или модули программы, листание курсов и желание пройти.',
  hint: 'Курсы школы: выбери курс и запишись на него',
  params: v.strictObject({
    courseId: v.optional(
      v.pipe(
        v.string(),
        v.uuid(),
        v.description('Курс; без него — первый опубликованный'),
      ),
    ),
  }),
  reads: [
    ListCoursesUcDef,
    GetCourseUcDef,
    GetModuleUcDef,
    GetModuleSnapshotUcDef,
    ListUserWishesUcDef,
  ],
  data: v.object({
    course: v.optional(
      v.pipe(
        CourseCard,
        v.description('Курс каталога; нет — доступных курсов нет'),
      ),
    ),
  }),
  actions: {
    openStage: {
      label: 'Открыть этап',
      description: 'Открывает этап курса — карточку с модулями этапа.',
      hint: 'Выбери этап — внутри его модули',
      input: v.object({ stage: StageNumber }),
      to: (): readonly AnyScreenDef[] => [StageCardScreenDef],
    },
    openModule: {
      label: 'Открыть модуль',
      description: 'Открывает модуль программы курса без этапов.',
      hint: 'Выбери модуль — внутри проекты и уроки',
      input: v.object({ moduleId: BrowseItemId('Модуль') }),
      to: (): readonly AnyScreenDef[] => [ModuleCardScreenDef],
    },
    prev: {
      label: '◀️ Пред. курс',
      description: 'Предыдущий курс каталога.',
      hint: 'Соседний курс каталога — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [CourseCardScreenDef],
    },
    next: {
      label: 'След. курс ▶️',
      description: 'Следующий курс каталога.',
      hint: 'Соседний курс каталога — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [CourseCardScreenDef],
    },
    want: {
      label: '🎓 Хочу пройти курс',
      description: 'Записывает желание пройти курс и открывает экран желания.',
      hint: 'Мы напишем, когда откроется набор',
      uc: CreateCourseWishUcDef,
      to: (): readonly AnyScreenDef[] => [CourseWishScreenDef],
    },
    myWish: {
      label: '🎯 Моё желание',
      description:
        'Открывает экран активного желания: продолжение анкеты и отмена.',
      hint: 'Продолжить анкету или отменить желание — на экране желания',
      to: (): readonly AnyScreenDef[] => [CourseWishScreenDef],
    },
    mainMenu: {
      label: '↩️ Главное меню',
      description: 'Возврат в главное меню.',
      hint: 'Вернуться в главное меню и выбрать другой раздел',
    },
  },
  catches: [WishErrors.ALREADY_EXISTS],
  exits: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню.',
    },
  },
  examples: {
    empty: {
      label: 'Пустой каталог',
      description: 'Опубликованных курсов нет — доступно только меню.',
      params: {},
      data: {},
    },
    noStages: {
      label: 'Курс без этапов',
      description: 'Этапов нет — карточка показывает модули программы.',
      params: { courseId: FULLSTACK },
      data: {
        course: {
          courseId: FULLSTACK,
          title: 'Fullstack JavaScript',
          position: { index: 0, total: 2 },
          nextId: ALGORITHMS,
          children: 'modules',
          childRows: [
            {
              number: 1,
              title: 'JavaScript Основы',
              childCount: 2,
              moduleId: JS_BASICS,
            },
            {
              number: 2,
              title: 'Продвинутый JavaScript',
              childCount: 1,
              moduleId: JS_ADVANCED,
            },
          ],
          canWant: true,
        },
      },
    },
    oneStage: {
      label: 'Курс с одним этапом',
      description:
        'Один этап — модули этапа и его заголовок в крошке, перехода на этап нет.',
      params: { courseId: FULLSTACK },
      data: {
        course: {
          courseId: FULLSTACK,
          title: 'Fullstack JavaScript',
          position: { index: 0, total: 2 },
          nextId: ALGORITHMS,
          children: 'modules',
          stageTitle: 'Синтаксис',
          childRows: [
            {
              number: 1,
              title: 'JavaScript Основы',
              childCount: 2,
              moduleId: JS_BASICS,
            },
            {
              number: 2,
              title: 'Продвинутый JavaScript',
              childCount: 1,
              moduleId: JS_ADVANCED,
            },
          ],
          canWant: true,
        },
      },
    },
    stages: {
      label: 'Курс с этапами',
      description: 'Два этапа — карточка показывает этапы, желания нет.',
      params: { courseId: FULLSTACK },
      data: {
        course: {
          courseId: FULLSTACK,
          title: 'Fullstack JavaScript',
          position: { index: 0, total: 2 },
          nextId: ALGORITHMS,
          children: 'stages',
          childRows: [
            { title: 'Синтаксис', childCount: 2, stage: 0 },
            { title: 'Алгоритмика', childCount: 1, stage: 1 },
          ],
          canWant: true,
        },
      },
    },
    withWish: {
      label: 'С активным желанием',
      description: 'Желание уже выражено — доступно «Моё желание».',
      params: { courseId: ALGORITHMS },
      data: {
        course: {
          courseId: ALGORITHMS,
          title: 'Алгоритмика',
          position: { index: 1, total: 2 },
          prevId: FULLSTACK,
          children: 'stages',
          childRows: [
            { title: 'Сортировки', childCount: 1, stage: 0 },
            { title: 'Структуры данных', childCount: 1, stage: 1 },
          ],
          canWant: false,
        },
      },
    },
    outsideList: {
      label: 'Курс вне каталога',
      description:
        'Курс открыт по адресу и в опубликованном списке его нет — позиции и соседей нет.',
      params: { courseId: ALGORITHMS },
      data: {
        course: {
          courseId: ALGORITHMS,
          title: 'Алгоритмика',
          children: 'stages',
          childRows: [
            { title: 'Сортировки', childCount: 1, stage: 0 },
            { title: 'Структуры данных', childCount: 1, stage: 1 },
          ],
          canWant: true,
        },
      },
    },
  },
});
