import { PersonLabel } from '@u7-scl/fe-app';
import { ProfileMessageSentScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Подтверждение отправки в беседе: «✅ Сообщение отправлено», кому ушло
 * (имя как в шапке формы) и что ответ придёт от бота. «Назад» вид гасит: он
 * вёл бы в форму уже отправленного сообщения; «👤 Профиль» остаётся.
 */
export const ProfileMessageSentView = ScreenPresenter.of(
  ProfileMessageSentScreenDef,
  {
    render: ({ data }, kit) => {
      const options = kit.options.filter((option) => option.kind !== 'back');
      if (data === undefined) {
        return kit.message(ProfileMessageSentScreenDef.label, options);
      }
      const text = new TextBuilder()
        .bold(ProfileMessageSentScreenDef.label)
        .paragraph()
        .text(`Кому: ${PersonLabel.of(data.person)}`)
        .paragraph()
        .text('Если человек ответит, ответ придёт от бота.');
      return kit.message(text.build(), options);
    },
  },
);
