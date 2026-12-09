import { GetUserUcDef, SetTimeZoneUcDef } from '@u7-scl/domain/user/contract';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { TIME_ZONES } from '../shared/time-zone-data';

/**
 * Настройки человека: его часовой пояс. Выбор из списка городов и сброс к
 * зоне школы — `setTimeZone`; после любого из них экран перечитывается на
 * месте и показывает новую зону. Метку зоны считает код экрана.
 */
export const ProfileSettingsScreenDef = ScreenDef.define({
  name: 'profileSettings',
  label: '⚙️ Настройки',
  description:
    'Свой часовой пояс: какой задан (или что время идёт по зоне школы), выбор города из списка и сброс к зоне школы — сброс виден, только пока зона задана.',
  hint: 'Настрой, по какому времени показывать тебе даты',
  params: v.strictObject({}),
  reads: [GetUserUcDef],
  data: v.object({
    timeZone: v.pipe(
      v.optional(v.string()),
      v.description('Часовой пояс человека (IANA); нет — время по зоне школы'),
    ),
    zoneLabel: v.pipe(
      v.optional(v.string()),
      v.description('Город зоны для человека; зона вне списка — её имя'),
    ),
  }),
  actions: {
    setZone: {
      label: '🕐 Часовой пояс',
      description:
        'Человек выбирает город из списка — его зона становится зоной показа дат и времени.',
      hint: 'Выбери город — даты и время покажу по его времени',
      uc: SetTimeZoneUcDef,
      fields: [
        {
          name: 'timeZone',
          schema: v.pipe(
            v.picklist(TIME_ZONES, 'Выбери город из списка'),
            v.description('Часовой пояс — имя зоны IANA из списка городов'),
          ),
          meaning: {
            label: 'Часовой пояс',
            hint: 'Выбери город — даты и время покажу по его времени',
          },
        },
      ],
    },
    resetZone: {
      label: '🏫 По зоне школы',
      description:
        'Сброс своей зоны: даты и время снова по зоне школы. Видно, только пока зона задана.',
      hint: 'Показывать время по зоне школы',
      uc: SetTimeZoneUcDef,
    },
  },
  examples: {
    unset: {
      label: 'Зона не задана',
      description: 'Время идёт по зоне школы; сброса нет.',
      params: {},
      data: {},
    },
    set: {
      label: 'Зона задана',
      description: 'Выбран город из списка; доступен сброс к зоне школы.',
      params: {},
      data: { timeZone: 'Asia/Oral', zoneLabel: 'Уральск' },
    },
  },
});
