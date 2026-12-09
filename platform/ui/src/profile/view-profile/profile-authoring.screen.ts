import {
  ListCoursesUcDef,
  ListModulesUcDef,
} from '@u7-scl/domain/course/contract';
import { F } from 'dmg-core';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { AuthoredListVo } from '../shared/authoring-data';

const MARINA = 'c0a1b2c3-1111-4a5b-8c6d-7e8f90a1b301';

/**
 * Окно «✍️ Авторство» карточки человека: опубликованные курсы и модули,
 * которые он написал, — число и названия. Описание, этапы и статусы в данные
 * не идут. Возврат — автокнопка «Назад» беседы.
 */
export const ProfileAuthoringScreenDef = ScreenDef.define({
  name: 'profileAuthoring',
  label: '✍️ Авторство',
  description:
    'Курсы и опубликованные модули человека: число и до десяти названий каждого, остальные — числом «ещё N». Оба чтения обязательны: окно и есть эти данные, отказ любого — отказ экрана.',
  hint: 'Что написал этот человек',
  params: v.strictObject({
    userId: F.uuid('человека, чьё авторство показано'),
  }),
  reads: [ListCoursesUcDef, ListModulesUcDef],
  data: v.object({
    courses: v.pipe(AuthoredListVo, v.description('Курсы автора')),
    modules: v.pipe(
      AuthoredListVo,
      v.description('Опубликованные модули автора'),
    ),
  }),
  examples: {
    both: {
      label: 'Курсы и модули',
      description: 'Оба раздела с названиями.',
      params: { userId: MARINA },
      data: {
        courses: {
          titles: ['Основы JavaScript', 'Node.js для начинающих'],
          total: 2,
        },
        modules: { titles: ['Замыкания и область видимости'], total: 1 },
      },
    },
    coursesOnly: {
      label: 'Только курсы',
      description: 'Модулей нет — раздел скрыт; курсов больше показанных.',
      params: { userId: MARINA },
      data: {
        courses: {
          titles: [
            'Основы JavaScript',
            'Node.js для начинающих',
            'TypeScript с нуля',
          ],
          total: 14,
        },
        modules: { titles: [], total: 0 },
      },
    },
    empty: {
      label: 'Ничего нет',
      description: 'Ни курсов, ни опубликованных модулей: одна фраза.',
      params: { userId: MARINA },
      data: {
        courses: { titles: [], total: 0 },
        modules: { titles: [], total: 0 },
      },
    },
  },
});
