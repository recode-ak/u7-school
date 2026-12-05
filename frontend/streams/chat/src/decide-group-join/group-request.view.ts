import { GroupRequestScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { GroupMoment } from '../student-group/group-moment';
import { GroupPerson } from '../student-group/group-person';

const HEAD = '🙋 Заявка в группу студентов';
const REASON = 'Основания войти нет.';

/**
 * Заявка в группу студентов в беседе: заголовок, «Кто:» — имя и ник подавшего
 * (если есть), момент подачи по зоне школы и либо причина «Основания войти нет.»,
 * либо строка итога решённой заявки. Кнопки «Принять» и «Отклонить» — действия
 * экрана, вид их не рисует.
 */
export const GroupRequestView = ScreenPresenter.of(GroupRequestScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined)
      return kit.message(
        new TextBuilder().text(GroupRequestScreenDef.label).build(),
      );
    const text = new TextBuilder().bold(HEAD).paragraph();
    const who = GroupPerson.label(data.name, data.nick);
    if (who !== '') text.bold('Кто:').text(` ${who}`).line();
    text
      .bold('Подана:')
      .text(` ${GroupMoment.format(data.requestedAt, context.timeZone)}`)
      .paragraph()
      .text(data.decisionLabel ?? REASON);
    return kit.message(text.build());
  },
});
