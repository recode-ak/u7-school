import { LocalZone } from '@u7-scl/kernel';
import { StreamCardScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Предел описания в карточке, знаков: остальные строки карточки укладываются
 * в лимит сообщения мессенджера вместе с описанием такого размера.
 */
const DESCRIPTION_LIMIT = 3000;

/** Описание по пределу: длинное обрезается, последний знак — «…». */
const cut = (text: string): string => {
  const chars = [...text];
  return chars.length <= DESCRIPTION_LIMIT
    ? text
    : `${chars.slice(0, DESCRIPTION_LIMIT - 1).join('')}…`;
};

/**
 * Карточка потока в беседе: название, описание, ментор, старт одной строкой
 * «дата, время» в зоне места собеседника (D-90), студенты, статус и модуль.
 * Строки ментора и модуля — только когда они есть. Действия и «Назад» —
 * вид и автокнопка беседы.
 */
export const StreamCardView = ScreenPresenter.of(StreamCardScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StreamCardScreenDef.label);
    const zone = LocalZone.of(context.timeZone);
    const text = new TextBuilder()
      .bold(`📋 «${data.title}»`)
      .paragraph()
      .italic(cut(data.description))
      .paragraph();
    if (data.mentorName !== undefined) {
      text.text(`👤 Ментор: ${data.mentorName}`).line();
    }
    text
      .text(
        `📅 Старт: ${zone.formatDate(data.startDate)}, ${zone.formatTime(data.startDate)}`,
      )
      .line()
      .text(`👥 Студентов: ${data.studentsCount}`)
      .line()
      .text(`📌 Статус: ${data.statusLabel}`);
    if (data.moduleTitle !== undefined) {
      text.line().text(`📚 Модуль: «${data.moduleTitle}»`);
    }
    return kit.message(text.build());
  },
});
