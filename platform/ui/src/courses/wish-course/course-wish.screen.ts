import { GetCourseUcDef } from '@u7-scl/domain/course/contract';
import {
  CancelWishUcDef,
  CreateCourseWishUcDef,
  ListUserWishesUcDef,
  WishErrors,
  WishEvents,
} from '@u7-scl/domain/wish/contract';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { WishScreenFields, WishTargetId } from '../shared/wish-data';

const COURSE_ID = '0b9d3a52-6f0e-4c1c-9d58-2f4f0e1a7a01';
const TITLE = 'JavaScript с нуля';

/**
 * Желание пройти курс: один экран на курс, состояние — из текущего желания
 * (нет, выражено, ждёт анкету, подтверждено). Действие пишет, экран после
 * него перечитывается.
 */
export const CourseWishScreenDef = ScreenDef.define({
  name: 'courseWish',
  label: 'Желание пройти курс',
  description:
    'Курс и состояние желания человека: хочу, продолжить анкету, отменить.',
  hint: 'Запишись на курс — напишем, когда откроется набор',
  params: v.strictObject({
    courseId: WishTargetId('Курс'),
  }),
  reads: [GetCourseUcDef, ListUserWishesUcDef],
  data: v.object(WishScreenFields),
  actions: {
    want: {
      label: '🎓 Хочу пройти курс',
      description: 'Фиксирует желание пройти курс; без активного желания.',
      hint: 'Мы напишем, когда откроется набор',
      uc: CreateCourseWishUcDef,
    },
    questionnaire: {
      label: '▶️ Продолжить анкету',
      description: 'Выход к анкете курса; желание ждёт анкету.',
      hint: 'Заверши анкету — и желание закрепится',
    },
    cancel: {
      label: '🗑️ Отменить желание',
      description: 'Отменяет выраженное или подтверждённое желание.',
      hint: 'Передумал — желание можно снять',
      uc: CancelWishUcDef,
      confirm: {
        label: 'Отменить желание пройти курс?',
        description: 'Желание будет снято; позже его можно выразить заново.',
      },
    },
    mainMenu: {
      label: '↩️ Главное меню',
      description: 'Возврат в главное меню.',
    },
  },
  refresh: [
    {
      event: WishEvents.confirmed,
      params: { courseId: 'courseId' },
      subject: 'userId',
    },
  ],
  catches: [WishErrors.ALREADY_EXISTS, WishErrors.NOT_FOUND],
  exits: {
    questionnaire: {
      label: 'К анкете',
      description: 'Человек пошёл заполнять анкету курса.',
      data: v.object({
        courseId: WishTargetId('Курс'),
      }),
    },
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню.',
    },
  },
  examples: {
    none: {
      label: 'Желания нет',
      description: 'Активного желания нет — доступно «Хочу».',
      params: { courseId: COURSE_ID },
      data: {
        title: TITLE,
        wish: 'none',
        canWant: true,
        canResume: false,
        canCancel: false,
      },
    },
    expressed: {
      label: 'Желание выражено',
      description: 'Желание зафиксировано — доступна отмена.',
      params: { courseId: COURSE_ID },
      data: {
        title: TITLE,
        wish: 'expressed',
        canWant: false,
        canResume: false,
        canCancel: true,
      },
    },
    pending: {
      label: 'Ждёт анкету',
      description: 'Анкета пришла отдельным сообщением — доступно продолжение.',
      params: { courseId: COURSE_ID },
      data: {
        title: TITLE,
        wish: 'pending',
        canWant: false,
        canResume: true,
        canCancel: false,
      },
    },
    confirmed: {
      label: 'Подтверждено анкетой',
      description: 'Анкета пройдена — доступна отмена.',
      params: { courseId: COURSE_ID },
      data: {
        title: TITLE,
        wish: 'confirmed',
        canWant: false,
        canResume: false,
        canCancel: true,
      },
    },
  },
});
