import { LocalZone } from '@u7-scl/kernel';
import { GROUP_INVITE_TEXTS, StreamEnrolledScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Своей живой записи в этом потоке нет: ни названия, ни кнопки входа в группу. */
const MISSING = '⚠️ Запись не найдена или недоступна';
const HEAD = '🎉 Запись на поток прошла!';

/**
 * «Вы записаны» в беседе: поздравление, название потока, дата и время начала
 * по зоне места, место встречи (если указано) и — когда пришла ссылка школы —
 * строка про заявку и кнопка-ссылка «Войти в группу». В учёбу ведёт кнопка
 * «🎓 Моя учёба» из действий экрана, а не строка подсказки. Без своей
 * живой записи этого потока — только строка «запись не найдена»: адрес
 * открывается по ссылке у любого.
 */
export const StreamEnrolledView = ScreenPresenter.of(StreamEnrolledScreenDef, {
  render: ({ data, context }, kit) => {
    const enrolled = data?.enrolled;
    if (enrolled === undefined) return kit.message(MISSING);
    const zone = LocalZone.of(context.timeZone);
    const text = new TextBuilder()
      .text(HEAD)
      .paragraph()
      .bold(`📚 «${enrolled.title}»`)
      .line()
      .bold('📅 Обучение начнётся:')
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
