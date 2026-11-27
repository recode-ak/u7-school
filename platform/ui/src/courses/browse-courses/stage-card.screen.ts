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
  ItemPosition,
  ModuleRow,
  StageNumber,
} from '../shared/browse-data';
import { ModuleCardScreenDef } from './module-card.screen';

const FULLSTACK = '5a1c9f2e-8b47-4c61-9d30-7e2b4a6c1f01';
const JS_BASICS = '6b2d0a3f-9c58-4d72-8e41-b3c5d7f92a10';
const JS_ADVANCED = '6b2d0a3f-9c58-4d72-8e41-b3c5d7f92a11';

/**
 * Карточка этапа: модули этапа и листание этапов курса. Этапа в программе
 * нет — данных карточки нет: адрес пришёл от контента до правки.
 */
export const StageCardScreenDef = ScreenDef.define({
  name: 'stageCard',
  label: 'Карточка этапа',
  description:
    'Этап курса: модули этапа, позиция этапа в программе и листание этапов.',
  hint: 'Этап курса: его модули по порядку',
  params: v.strictObject({
    courseId: BrowseItemId('Курс'),
    stage: StageNumber,
  }),
  reads: [GetCourseUcDef, GetModuleUcDef, GetModuleSnapshotUcDef],
  data: v.object({
    stage: v.optional(
      v.pipe(
        v.object({
          ...CardFields,
          position: ItemPosition,
          modules: v.pipe(
            v.array(ModuleRow),
            v.description('Модули этапа — строки карточки и кнопки перехода'),
          ),
        }),
        v.description(
          'Этап курса; нет — этап не найден в программе или недоступен',
        ),
      ),
    ),
  }),
  actions: {
    openModule: {
      label: 'Открыть модуль',
      description: 'Открывает модуль этапа — карточку с проектами.',
      hint: 'Выбери модуль — внутри проекты и уроки',
      input: v.object({ moduleId: BrowseItemId('Модуль') }),
      row: { list: 'stage.modules', key: 'moduleId', label: 'label' },
      to: (): readonly AnyScreenDef[] => [ModuleCardScreenDef],
    },
    prev: {
      label: '◀️ Пред. этап',
      description: 'Предыдущий этап программы курса.',
      hint: 'Соседний этап курса — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [StageCardScreenDef],
    },
    next: {
      label: 'След. этап ▶️',
      description: 'Следующий этап программы курса.',
      hint: 'Соседний этап курса — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [StageCardScreenDef],
    },
  },
  examples: {
    stage: {
      label: 'Этап с модулями',
      description: 'Первый из двух этапов: два модуля, есть следующий этап.',
      params: { courseId: FULLSTACK, stage: 0 },
      data: {
        stage: {
          crumbs: [{ level: 'course', title: 'Fullstack JavaScript' }],
          title: 'Синтаксис',
          position: { index: 0, total: 2 },
          modules: [
            {
              number: 1,
              title: 'JavaScript Основы',
              label: '1. JavaScript Основы',
              childCount: 2,
              moduleId: JS_BASICS,
            },
            {
              number: 2,
              title: 'Продвинутый JavaScript',
              label: '2. Продвинутый JavaScript',
              childCount: 1,
              moduleId: JS_ADVANCED,
            },
          ],
        },
      },
    },
    missing: {
      label: 'Этапа нет',
      description:
        'Этап правили после выдачи ссылки — карточки нет, экран говорит об этом.',
      params: { courseId: FULLSTACK, stage: 7 },
      data: {},
    },
  },
});
