import { GetUserUcDef, SetTimeZoneUcDef } from '@u7-scl/domain/user/contract';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { TIME_ZONES } from '../shared/time-zone-data';

/** Где найти имя своей зоны: список зон базы IANA, столбец «TZ identifier». */
const TZ_LIST_URL =
  'https://en.wikipedia.org/wiki/List_of_tz_database_time_zones';

/** Своя зона — имя, которое примет `setTimeZone`: проверка домена, не своя копия. */
const knownZone = (name: string): boolean =>
  name !== '' &&
  v.safeParse(SetTimeZoneUcDef.input.entries.timeZone, name).success;

/**
 * Настройки человека: его часовой пояс. Выбор города из списка, своя зона
 * по имени IANA и сброс к зоне школы — `setTimeZone`; после любого из них
 * экран перечитывается на месте и показывает новую зону. Метку и смещение
 * зоны считает код экрана.
 */
export const ProfileSettingsScreenDef = ScreenDef.define({
  name: 'profileSettings',
  label: '⚙️ Настройки',
  description:
    'Свой часовой пояс: какой задан — город или имя зоны и смещение от UTC (или что время идёт по зоне школы); выбор города из списка (рядом смещение), своя зона по имени IANA со ссылкой на список зон и сброс к зоне школы — сброс виден, только пока зона задана.',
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
    zoneOffset: v.pipe(
      v.optional(v.string()),
      v.description('Смещение зоны от UTC сейчас: «UTC+5»; зоны нет — нет'),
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
    customZone: {
      label: '✏️ Своя зона',
      description:
        'Человек вводит имя своей зоны IANA (`Europe/Berlin`, `Asia/Dubai`) — для города вне списка; неизвестное имя получает замечание у поля.',
      hint: 'Твоего города нет в списке — впиши свою зону',
      uc: SetTimeZoneUcDef,
      fields: [
        {
          name: 'timeZone',
          schema: v.pipe(
            v.string(),
            // Описание — до преобразования: после него JSON Schema графа
            // описание не видит; не `v.trim()` — его она не переводит
            // (K-20261118-rr34).
            v.description('Часовой пояс — имя зоны IANA'),
            v.transform((name) => name.trim()),
            v.check(
              knownZone,
              'Не знаю такой зоны — впиши имя из списка, например Europe/Berlin',
            ),
          ),
          meaning: {
            label: 'Часовой пояс',
            hint: `Впиши имя зоны по стандарту IANA, например Europe/Berlin или Asia/Dubai. Список зон — ${TZ_LIST_URL}, столбец «TZ identifier».`,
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
      description:
        'Выбран город из списка: город, зона и смещение; доступен сброс к зоне школы.',
      params: {},
      data: {
        timeZone: 'Asia/Oral',
        zoneLabel: 'Уральск',
        zoneOffset: 'UTC+5',
      },
    },
    custom: {
      label: 'Своя зона',
      description: 'Зона вне списка городов: имя зоны и смещение.',
      params: {},
      data: {
        timeZone: 'Asia/Dubai',
        zoneLabel: 'Asia/Dubai',
        zoneOffset: 'UTC+4',
      },
    },
  },
});
