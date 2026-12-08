import { LocalZone } from '@u7-scl/kernel';
import {
  GROUP_INVITE_TEXTS,
  STREAM_ENROLL_TEXTS,
  StreamEnrolledScreenDef,
} from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Своей живой записи в этом потоке нет: ни названия, ни кнопки входа в группу. */
const MISSING = '⚠️ Запись не найдена или недоступна';
const HEAD = '🎉 Запись на поток прошла!';
const STARTED = '📅 Поток идёт с:';
const STARTS = '📅 Обучение начнётся:';

/**
 * «Вы записаны» в беседе: поздравление, название потока, дата и время начала
 * по зоне места (`enrolled` — «Обучение начнётся», `active` — «Поток идёт с»,
 * дата может быть в прошлом), место встречи (если указано) и — когда пришла
 * ссылка школы — строка про заявку и кнопка-ссылка «Войти в группу». Заявка в
 * идущий поток — только «Заявка отправлена» и название потока. В учёбу ведёт кнопка
 * «🎓 Моя учёба» из действий экрана, а не строка подсказки. Без своей
 * живой записи этого потока — только строка «запись не найдена»: адрес
 * открывается по ссылке у любого.
 */
export const StreamEnrolledView = ScreenPresenter.of(StreamEnrolledScreenDef, {
  render: ({ data, context }, kit) => {
    const enrolled = data?.enrolled;
    if (enrolled === undefined) return kit.message(MISSING);
    // Даты старта у заявки нет: схема данных разрешает её отсутствие только здесь.
    if (enrolled.state === 'requested' || enrolled.startDate === undefined) {
      return kit.message(
        new TextBuilder()
          .text(STREAM_ENROLL_TEXTS.requestSent)
          .paragraph()
          .bold(`📚 «${enrolled.title}»`)
          .build(),
      );
    }
    const zone = LocalZone.of(context.timeZone);
    const text = new TextBuilder()
      .text(HEAD)
      .paragraph()
      .bold(`📚 «${enrolled.title}»`)
      .line()
      .bold(enrolled.state === 'active' ? STARTED : STARTS)
      .text(
        ` ${zone.formatDate(enrolled.startDate)} в ${zone.formatTime(enrolled.startDate)}`,
      );
    if (enrolled.venue !== undefined) {
      text.line().bold('📍 Место:').text(` ${enrolled.venue}`);
    }
    const url = enrolled.groupInviteUrl;
    if (url === undefined) return kit.message(text.build());
    text.paragraph().text(GROUP_INVITE_TEXTS.note);
    return kit.message(text.build(), kit.options, [
      kit.link(GROUP_INVITE_TEXTS.button, url),
    ]);
  },
});
