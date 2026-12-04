import { LocalZone } from '@u7-scl/kernel';
import { GROUP_INVITE_TEXTS, StreamCardScreenDef } from '@u7-scl/ui';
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
 * Карточка потока в беседе: название, описание, ментор, старт — дата и время
 * по зоне места с подписью зоны, место, студенты, статус и модуль. Строки
 * ментора, места и модуля — только когда они есть. Кодовое слово видит тот, кто вправе править поток; остальным
 * — только признак «запись по слову». Действия и «Назад» — вид и
 * автокнопка беседы. У своей живой записи — строка про заявку и кнопка-ссылка
 * «Войти в группу».
 */
export const StreamCardView = ScreenPresenter.of(StreamCardScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StreamCardScreenDef.label);
    const text = new TextBuilder()
      .bold(`📋 «${data.title}»`)
      .paragraph()
      .italic(cut(data.description))
      .paragraph();
    if (data.mentorName !== undefined) {
      text.text(`👤 Ментор: ${data.mentorName}`).line();
    }
    const zone = LocalZone.of(context.timeZone);
    text
      .text(
        `📅 Старт: ${zone.formatDate(data.startDate)} в ${zone.formatTime(data.startDate)}`,
      )
      .line();
    if (data.venue !== undefined) {
      text.text(`📍 Место: ${data.venue}`).line();
    }
    text
      .text(`👥 Студентов: ${data.studentsCount}`)
      .line()
      .text(`📌 Статус: ${data.statusLabel}`);
    if (data.moduleTitle !== undefined) {
      text.line().text(`📚 Модуль: «${data.moduleTitle}»`);
    }
    const mayEdit = data.canEditDescription || data.canEditEnrollment;
    if (mayEdit && data.enrollmentKey !== undefined) {
      text.line().text(`🔑 Кодовое слово: «${data.enrollmentKey}»`);
    } else if (mayEdit && !data.requiresEnrollmentKey) {
      text.line().text('🔑 Кодовое слово: не задано');
    } else if (!mayEdit && data.requiresEnrollmentKey) {
      text.line().text('🔑 Запись по кодовому слову');
    }
    const url = data.groupInviteUrl;
    if (url === undefined) return kit.message(text.build());
    text.paragraph().text(GROUP_INVITE_TEXTS.note);
    return kit.message(text.build(), kit.options, [
      kit.link(GROUP_INVITE_TEXTS.button, url),
    ]);
  },
});
