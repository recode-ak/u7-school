import { StreamNextScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { NextChoiceTexts } from './next-choice-texts';

/**
 * «Что дальше?» в беседе: заголовок, строка про поток, одно пояснение по
 * исходу записи, у завершившего — что ждёт после каждой кнопки (подпись
 * кнопки жирным — последствие), и — если выбор известен — «Твой выбор». Кнопки
 * выбора и «К потоку» — действия экрана, вид их не рисует.
 */
export const StreamNextView = ScreenPresenter.of(StreamNextScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamNextScreenDef.label);
    const text = new TextBuilder()
      .bold(StreamNextScreenDef.label)
      .line()
      .bold('Поток:')
      .text(` «${data.streamTitle}»`);
    // Исход учёбы — с подписью; пояснение «выбирать нечего» — фразой.
    if (data.choiceNoteLabel !== undefined) {
      text.line().bold('Итог:').text(` ${data.choiceNoteLabel}`);
    } else if (data.noteLabel !== undefined) {
      text.line().text(data.noteLabel);
    }
    const choices = new StreamNextChoices(data).pairs();
    if (choices.length > 0) text.paragraph();
    choices.forEach(([label, consequence], index) => {
      if (index > 0) text.line();
      text.bold(label).text(` — ${consequence}`);
    });
    if (data.preferenceLabel !== undefined) {
      if (choices.length > 0) text.paragraph();
      else text.line();
      text.bold('Твой выбор:').text(` «${data.preferenceLabel}».`);
    }
    return kit.message(text.build());
  },
});

type Data = NonNullable<DataOf<typeof StreamNextScreenDef>>;

/**
 * Что ждёт после каждой кнопки выбора: пары «подпись кнопки — последствие»
 * в порядке кнопок. Только у завершившего; «дальше» — только у прошедшего.
 * Подписи — те же, что у действий экрана, последствия — `NextChoiceTexts`.
 */
class StreamNextChoices {
  constructor(private readonly data: Data) {}

  pairs(): readonly (readonly [string, string])[] {
    const { data } = this;
    if (!data.canChooseRepeat) return [];
    const { actions } = StreamNextScreenDef;
    const texts = NextChoiceTexts.of(data);
    return [
      ...(data.canChooseNext
        ? [[actions.wantsNext.label, texts.consequence('wants_next')] as const]
        : []),
      [actions.wantsRepeat.label, texts.consequence('wants_repeat')],
      [actions.undecided.label, texts.consequence('undecided')],
    ];
  }
}
