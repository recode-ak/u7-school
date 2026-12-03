import { GROUP_INVITE_TEXTS, StreamNextScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * «Что дальше?» в беседе: заголовок, строка про поток, одно пояснение по
 * исходу записи и — если выбор известен — «Твой выбор». После «дальше» или
 * «повторить» — строка про заявку и кнопка-ссылка «Войти в группу». Кнопки
 * выбора и «К потоку» — действия экрана, вид их не рисует.
 */
export const StreamNextView = ScreenPresenter.of(StreamNextScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamNextScreenDef.label);
    const text = new TextBuilder()
      .bold(StreamNextScreenDef.label)
      .line()
      .text(`Поток «${data.streamTitle}».`);
    const note = data.choiceNoteLabel ?? data.noteLabel;
    if (note !== undefined) text.line().text(note);
    if (data.preferenceLabel !== undefined) {
      text.line().text(`Твой выбор: «${data.preferenceLabel}».`);
    }
    const url = data.groupInviteUrl;
    if (url === undefined) return kit.message(text.build());
    text.paragraph().text(GROUP_INVITE_TEXTS.note);
    return kit.message(text.build(), kit.options, [
      kit.link(GROUP_INVITE_TEXTS.button, url),
    ]);
  },
});
