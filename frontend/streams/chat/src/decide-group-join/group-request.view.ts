import { PersonLabel } from '@u7-scl/fe-app';
import { ContactLinks } from '@u7-scl/fe-profile-chat/public';
import { GroupRequestScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { GroupMoment } from '../student-group/group-moment';

const HEAD = '🙋 Заявка в группу студентов';
const REASON = 'Основания войти нет.';

/**
 * Заявка в группу студентов в беседе: заголовок, «Кто:» — подавший (если
 * есть) с ником ссылкой или подсказкой и кнопкой группы сообщества, момент
 * подачи по зоне школы и либо причина «Основания войти нет.», либо строка
 * итога решённой заявки. Кнопки «Принять», «Отклонить» и «Профиль» — действия
 * экрана, вид их не рисует.
 */
export const GroupRequestView = ScreenPresenter.of(GroupRequestScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined)
      return kit.message(
        new TextBuilder().text(GroupRequestScreenDef.label).build(),
      );
    const text = new TextBuilder().bold(HEAD).paragraph();
    const contact =
      data.applicant === undefined
        ? undefined
        : ContactLinks.of(data.applicant.person, data.applicant.communityUrl);
    if (data.applicant !== undefined && contact !== undefined) {
      text
        .bold('Кто:')
        .text(` ${PersonLabel.of(data.applicant.person)}`)
        .line();
      if (contact.hasNick) {
        contact.appendNick(text);
        text.line();
      }
    }
    text
      .bold('Подана:')
      .text(` ${GroupMoment.format(data.requestedAt, context.timeZone)}`);
    if (contact !== undefined && !contact.hasNick) {
      text.paragraph();
      contact.appendHint(text);
    }
    text.paragraph().text(data.decisionLabel ?? REASON);
    return kit.message(
      text.build(),
      kit.options,
      contact === undefined ? [] : contact.links(kit),
    );
  },
});
