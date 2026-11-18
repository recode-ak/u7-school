import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { SchoolHubScreenDef } from './school-hub.screen';

/** Пример сведений: школа без сайта. */
const INFO_EXAMPLE = {
  name: 'U7 School',
  description:
    'Мы учим не программированию. Мы учим быть программистом и работать в команде.',
  address: 'г. Уральск, ул. Исатая-Махамбета, 84',
  phone: '+7 777 287 8182',
};

/**
 * Сведения о школе: адрес и контакты из сведений при сборке, UC не
 * читает; сайта нет — поля нет. Возврат в хаб — явное действие.
 */
export const SchoolInfoScreenDef = ScreenDef.define({
  name: 'schoolInfo',
  label: 'О школе',
  description: 'Адрес и контакты школы.',
  params: v.strictObject({}),
  reads: [],
  data: v.object({
    name: v.pipe(v.string(), v.description('Название школы')),
    description: v.pipe(v.string(), v.description('Описание школы')),
    address: v.pipe(v.string(), v.description('Адрес школы')),
    phone: v.pipe(v.string(), v.description('Телефон школы')),
    site: v.optional(
      v.pipe(v.string(), v.url(), v.description('Сайт школы, если есть')),
    ),
  }),
  actions: {
    hub: {
      label: '⬅️ Назад в школу',
      description: 'Возврат в хаб школы.',
      to: (): readonly AnyScreenDef[] => [SchoolHubScreenDef],
    },
  },
  examples: {
    withSite: {
      label: 'Школа с сайтом',
      description: 'Сайт есть — строка сайта показана.',
      params: {},
      data: { ...INFO_EXAMPLE, site: 'https://u7.school' },
    },
    noSite: {
      label: 'Школа без сайта',
      description: 'Сайта нет — строки сайта нет.',
      params: {},
      data: INFO_EXAMPLE,
    },
  },
});
