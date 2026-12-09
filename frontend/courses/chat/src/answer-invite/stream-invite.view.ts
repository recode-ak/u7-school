import { PersonLabel } from '@u7-scl/fe-app';
import { ContactLinks } from '@u7-scl/fe-profile-chat/public';
import { LocalZone } from '@u7-scl/kernel';
import { STREAM_ENROLL_TEXTS, StreamInviteScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

const KEY_NEEDED = '🔑 Для записи нужен ключ — его выдаёт ментор.';

/** Условие записи по признакам потока из данных: вход закрыт, заявка в идущий поток, ключ или свободная запись. */
const conditionOf = (data: {
  readonly acceptsEntry: boolean;
  readonly isEnrolling: boolean;
  readonly requiresEnrollmentKey: boolean;
}): string => {
  if (!data.acceptsEntry) return '🔒 Набор на поток закрыт.';
  if (!data.isEnrolling) {
    return data.requiresEnrollmentKey
      ? `${STREAM_ENROLL_TEXTS.byRequest}.\n${KEY_NEEDED}`
      : `${STREAM_ENROLL_TEXTS.byRequest}.`;
  }
  return data.requiresEnrollmentKey ? KEY_NEEDED : 'Запись свободная.';
};

/**
 * Приглашение на поток в беседе: цель, поток, старт в зоне места собеседника
 * (D-90), ментор — строкой только с профилем (ник ссылкой, без ника —
 * подсказка и кнопка группы сообщества), условие записи (набор, заявка в
 * идущий поток или закрыто). Действия и
 * «Назад» — вид и автокнопка беседы (D-UI-108).
 */
export const StreamInviteView = ScreenPresenter.of(StreamInviteScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StreamInviteScreenDef.label);
    const zone = LocalZone.of(context.timeZone);
    const noun = data.kind === 'course' ? 'курс' : 'модуль';
    const text = new TextBuilder()
      .bold(`📣 Набор на ${noun} «${data.title}»`)
      .paragraph()
      .bold('📚 Поток:')
      .text(` «${data.stream}»`)
      .line()
      .bold('📅 Старт:')
      .text(` ${zone.formatDate(data.start)}, ${zone.formatTime(data.start)}`);
    const contact =
      data.mentor === undefined
        ? undefined
        : ContactLinks.of(data.mentor.person, data.mentor.communityUrl);
    if (data.mentor !== undefined && contact !== undefined) {
      text
        .line()
        .bold('👤 Ментор:')
        .text(` ${PersonLabel.of(data.mentor.person)}`);
      if (contact.hasNick) {
        text.line();
        contact.appendNick(text);
      } else {
        text.paragraph();
        contact.appendHint(text);
      }
    }
    text.paragraph().text(conditionOf(data));
    return kit.message(
      text.build(),
      kit.options,
      contact === undefined ? [] : contact.links(kit),
    );
  },
});
