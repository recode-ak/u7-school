import { ProfileReplyScreenDef } from '@u7-scl/ui';
import { ScreenPresenter } from 'dmg-ui/chat-ui';
import { MessageRecipientText } from '../shared/message-recipient-text';

/**
 * Форма «Ответить» в беседе: как «Написать», шапка — «Ответ для …». Кнопки
 * «Отправить» нет; адресат остановил бота — причина и другой путь связи.
 */
export const ProfileReplyView = ScreenPresenter.of(ProfileReplyScreenDef, {
  render: ({ data, actions }, kit) => {
    if (data === undefined) return kit.message(ProfileReplyScreenDef.label);
    const recipient = MessageRecipientText.of({ data, actions });
    return kit.message(
      recipient.text('↩️ Ответ. Кому:').build(),
      MessageRecipientText.withoutSend(kit.options),
      recipient.links(kit),
    );
  },
});
