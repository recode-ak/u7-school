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

/** День школы `ГГГГ-ММ-ДД` — строкой `дд.мм.гггг`; время старта не показывается. */
const formatDay = (day: string): string => day.split('-').reverse().join('.');

/**
 * Карточка потока в беседе: название, описание, ментор, старт — день школы
 * без времени, студенты, статус и модуль. Строки ментора и модуля — только
 * когда они есть. Кодовое слово видит тот, кто вправе править поток; остальным
 * — только признак «запись по слову». Действия и «Назад» — вид и
 * автокнопка беседы. У своей живой записи — строка про заявку и кнопка-ссылка
 * «Войти в группу».
 */
export const StreamCardView = ScreenPresenter.of(StreamCardScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamCardScreenDef.label);
    const text = new TextBuilder()
      .bold(`📋 «${data.title}»`)
      .paragraph()
      .italic(cut(data.description))
      .paragraph();
    if (data.mentorName !== undefined) {
      text.text(`👤 Ментор: ${data.mentorName}`).line();
    }
    text
      .text(`📅 Старт: ${formatDay(data.startDay)}`)
      .line()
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
