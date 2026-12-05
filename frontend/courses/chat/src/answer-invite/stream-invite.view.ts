import { LocalZone } from '@u7-scl/kernel';
import { StreamInviteScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Приглашение на поток в беседе: цель, поток, старт в зоне места собеседника
 * (D-90), ментор — строкой только с профилем, условие записи. Действия и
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
    if (data.mentor !== undefined) {
      const nick =
        data.mentor.nick === undefined ? '' : ` (t.me/${data.mentor.nick})`;
      text.line().bold('👤 Ментор:').text(` ${data.mentor.name}${nick}`);
    }
    const condition = !data.isEnrolling
      ? '🔒 Набор на поток закрыт.'
      : data.requiresEnrollmentKey
        ? '🔑 Для записи нужен ключ — его выдаёт ментор.'
        : 'Запись свободная.';
    text.paragraph().text(condition);
    return kit.message(text.build());
  },
});
