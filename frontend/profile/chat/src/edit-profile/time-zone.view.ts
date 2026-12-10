import { TimeZoneScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

type Data = DataOf<typeof TimeZoneScreenDef>;

/** Где найти имя своей зоны: список зон базы IANA, столбец «TZ identifier». */
const TZ_LIST_URL =
  'https://en.wikipedia.org/wiki/List_of_tz_database_time_zones';

/** Строка «Сейчас» словами: зона человека или, пока она не задана, зона школы. */
class ZoneWords {
  private constructor() {}

  /** Зона человека: город и смещение; не задана — «по времени школы (город, смещение)». */
  static now(data: Data): string {
    const { zoneLabel, zoneOffset, school } = data;
    if (zoneLabel === undefined) {
      return `по времени школы (${school.city}, ${school.offset})`;
    }
    return zoneOffset === undefined || zoneOffset === zoneLabel
      ? zoneLabel
      : `${zoneLabel} (${zoneOffset})`;
  }
}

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
      .text(` ${ZoneWords.now(data)}`)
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
