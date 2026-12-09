import { PersonLabel } from '@u7-scl/fe-app';
import { ContactLinks } from '@u7-scl/fe-profile-chat/public';
import { LocalZone } from '@u7-scl/kernel';
import { GROUP_INVITE_TEXTS, StreamCardScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';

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
 * Карточка потока в беседе: название, описание, ментор (ник ссылкой, без ника
 * — подсказка и кнопка группы сообщества), старт — дата и время по зоне места
 * с подписью зоны, место, студенты, статус и модуль. Строки ментора, места и
 * модуля — только когда они есть. Кодовое слово видит тот, кто вправе править поток; остальным
 * — только признак «запись по слову». Действия и «Назад» — вид и
 * автокнопка беседы. У своей живой записи — строка про заявку и кнопка-ссылка
 * «Войти в группу».
 */
export const StreamCardView = ScreenPresenter.of(StreamCardScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StreamCardScreenDef.label);
    // Однотипные — рядом: сведения о потоке, управление, переходы.
    // Число ждущих заявок — в подписи кнопки: «📨 Заявки (N)».
    const labelled = kit.options.map((option) =>
      option.kind === 'action' &&
      option.name === 'requests' &&
      data.requestsCount !== undefined
        ? { ...option, label: `${option.label} (${data.requestsCount})` }
        : option,
    );
    const options = ViewRows.of(labelled)
      .join('about', ['details', 'students', 'reviews'])
      .join('manage', ['edit', 'activate', 'complete', 'archive'])
      .join('exits', ['myStreams', 'mainMenu']).options;
    const text = new TextBuilder()
      .bold(`📋 «${data.title}»`)
      .paragraph()
      .italic(cut(data.description))
      .paragraph();
    const contact =
      data.mentor === undefined
        ? undefined
        : ContactLinks.of(data.mentor.person, data.mentor.communityUrl);
    if (data.mentor !== undefined && contact !== undefined) {
      text
        .bold('👤 Ментор:')
        .text(` ${PersonLabel.of(data.mentor.person)}`)
        .line();
      if (contact.hasNick) {
        contact.appendNick(text);
        text.line();
      }
    }
    const zone = LocalZone.of(context.timeZone);
    text
      .bold('📅 Старт:')
      .text(
        ` ${zone.formatDate(data.startDate)} в ${zone.formatTime(data.startDate)}`,
      )
      .line();
    if (data.venue !== undefined) {
      text.bold('📍 Место:').text(` ${data.venue}`).line();
    }
    text
      .bold('👥 Студентов:')
      .text(` ${data.studentsCount}`)
      .line()
      .bold('📌 Статус:')
      .text(` ${data.statusLabel}`);
    if (data.moduleTitle !== undefined) {
      text.line().bold('📚 Модуль:').text(` «${data.moduleTitle}»`);
    }
    const mayEdit = data.canEditDescription || data.canEditEnrollment;
    if (mayEdit && data.enrollmentKey !== undefined) {
      text.line().bold('🔑 Кодовое слово:').text(` «${data.enrollmentKey}»`);
    } else if (mayEdit && !data.requiresEnrollmentKey) {
      text.line().bold('🔑 Кодовое слово:').text(' не задано');
    } else if (!mayEdit && data.requiresEnrollmentKey) {
      text.line().text('🔑 Запись по кодовому слову');
    }
    if (contact !== undefined && !contact.hasNick) {
      text.paragraph();
      contact.appendHint(text);
    }
    const links = contact === undefined ? [] : contact.links(kit);
    const url = data.groupInviteUrl;
    if (url === undefined) return kit.message(text.build(), options, links);
    text.paragraph().text(GROUP_INVITE_TEXTS.note);
    return kit.message(text.build(), options, [
      ...links,
      kit.link(GROUP_INVITE_TEXTS.button, url),
    ]);
  },
});
