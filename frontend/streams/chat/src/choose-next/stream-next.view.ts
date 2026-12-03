import { StreamNextScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * «Что дальше?» в беседе: заголовок, строка про поток, одно пояснение по
 * исходу записи и — если выбор известен — «Твой выбор». Кнопки выбора и
 * «К потоку» — действия экрана, вид их не рисует.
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
    return kit.message(text.build());
  },
});
