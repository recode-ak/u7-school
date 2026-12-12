import { GetModuleUcDef } from '@u7-scl/domain/course/contract';
import {
  CancelWishUcDef,
  CreateModuleWishUcDef,
  ListUserWishesUcDef,
  WishErrors,
} from '@u7-scl/domain/wish/contract';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { WishScreenFields, WishTargetId } from '../shared/wish-data';

const MODULE_ID = '5c1e7a90-3b2d-4f6e-8a14-9d0c2b7e4f02';
const TITLE = 'Основы JavaScript';

/**
 * Желание пройти модуль: один экран на модуль, состояние — из текущего
 * желания. Анкеты у модуля нет: статус `pending` домен не даёт.
 */
export const ModuleWishScreenDef = ScreenDef.define({
  name: 'moduleWish',
  label: 'Желание пройти модуль',
  description: 'Модуль и состояние желания человека: хочу, отменить.',
  hint: 'Запишись на модуль — сообщим, когда откроется набор',
  params: v.strictObject({
    moduleId: WishTargetId('Модуль'),
  }),
  reads: [GetModuleUcDef, ListUserWishesUcDef],
  data: v.object(WishScreenFields),
  actions: {
    want: {
      label: '🎓 Хочу пройти модуль',
      description: 'Фиксирует желание пройти модуль; без активного желания.',
      hint: 'Мы напишем, когда откроется набор',
      uc: CreateModuleWishUcDef,
    },
    cancel: {
      label: '🗑️ Отменить желание',
      description: 'Отменяет выраженное желание пройти модуль.',
      hint: 'Передумал — желание можно снять',
      uc: CancelWishUcDef,
      confirm: {
        label: 'Отменить желание пройти модуль?',
        description: 'Желание будет снято; позже его можно выразить заново.',
      },
    },
    mainMenu: {
      label: '↩️ Главное меню',
      description: 'Возврат в главное меню.',
    },
  },
  catches: [WishErrors.ALREADY_EXISTS, WishErrors.NOT_FOUND],
  exits: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Открываю главное меню.',
      note: false,
    },
  },
  examples: {
    none: {
      label: 'Желания нет',
      description: 'Активного желания нет — доступно «Хочу».',
      params: { moduleId: MODULE_ID },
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
      params: { moduleId: MODULE_ID },
      data: {
        title: TITLE,
        wish: 'expressed',
        canWant: false,
        canResume: false,
        canCancel: true,
      },
    },
  },
});
