import { TimeZoneScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

type Data = DataOf<typeof TimeZoneScreenDef>;

/** Где найти имя своей зоны: список зон базы IANA, столбец «TZ identifier». */
const TZ_LIST_URL =
  'https://en.wikipedia.org/wiki/List_of_tz_database_time_zones';

/**
 * Зона школы словами: город и смещение первой строки списка — по ней идёт
 * время, пока своя зона не задана. Смещение — в скобках строки `line`.
 */
const schoolZoneOf = (data: Data): string => {
  const school = data.zones[0];
  if (school === undefined) return 'по времени школы';
  const offset = /\(([^)]+)\)/.exec(school.line)?.[1];
  return `по времени школы (${[school.city, offset].filter((part) => part !== undefined).join(', ')})`;
};

/** Зона человека: город и смещение; не задана — зона школы. */
const nowOf = (data: Data): string => {
  const { zoneLabel, zoneOffset } = data;
  if (zoneLabel === undefined) return schoolZoneOf(data);
  return zoneOffset === undefined || zoneOffset === zoneLabel
    ? zoneLabel
    : `${zoneLabel} (${zoneOffset})`;
};

/**
 * «Часовой пояс» в беседе: строка «Сейчас», города списка номерами (кнопки —
 * цифры, набранная цифра — тот же выбор) и приглашение написать зону IANA,
 * если города нет в списке, со ссылкой на список зон. Тексты — снимки примеров.
 */
export const TimeZoneView = ScreenPresenter.of(TimeZoneScreenDef, {
  choices: { pick: 'numbers' },
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(TimeZoneScreenDef.label);
    const text = new TextBuilder()
      .bold(TimeZoneScreenDef.label)
      .paragraph()
      .bold('Сейчас:')
      .text(` ${nowOf(data)}`)
      .paragraph()
      .text(kit.choices('pick'))
      .paragraph()
      .text('Нет своего города? Напиши зону IANA, например Europe/Berlin.')
      .line()
      .text('Список зон: ')
      .link(TZ_LIST_URL, TZ_LIST_URL);
    // «Своя зона» кнопкой не показываем: приглашение выше — писать сразу.
    const shown = kit.options.filter(
      (option) => !(option.kind === 'action' && option.name === 'write'),
    );
    return kit.message(text.build(), shown);
  },
});
