import { ProfileMessageScreenDef } from '@u7-scl/ui';
import { ScreenPresenter } from 'dmg-ui/chat-ui';
import { MessageRecipientText } from '../shared/message-recipient-text';

/**
 * Форма «Написать» в беседе: шапка с именем адресата и просьба набрать текст;
 * кнопки «Отправить» нет — текст набирают сразу. Адресат остановил бота —
 * причина и другой путь связи.
 */
export const ProfileMessageView = ScreenPresenter.of(ProfileMessageScreenDef, {
  render: ({ data, actions }, kit) => {
    if (data === undefined) return kit.message(ProfileMessageScreenDef.label);
    const recipient = MessageRecipientText.of({ data, actions });
    return kit.message(
      recipient.text('✉️ Кому:').build(),
      MessageRecipientText.withoutSend(kit.options),
      recipient.links(kit),
    );
  },
});
