import { StreamEditScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Что правит каждая форма — строки «подпись: значение». */
const WHAT = {
  description:
    'название, место, описание, цель, результат, правила, аудитория и «Дополнительно».',
  enrollment: 'старт и кодовое слово — пока идёт набор.',
} as const;

/**
 * Правка потока в беседе: заголовок с названием потока и что правит каждая
 * форма — «Описание» и «Набор». Формы и «⬅️ К потоку» — действия экрана;
 * отключённый «Набор» с причиной рисует беседа.
 */
export const StreamEditView = ScreenPresenter.of(StreamEditScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamEditScreenDef.label);
    const text = new TextBuilder()
      .bold(`${StreamEditScreenDef.label} «${data.title}»`)
      .paragraph()
      .bold('Описание:')
      .text(` ${WHAT.description}`)
      .line()
      .bold('Набор:')
      .text(` ${WHAT.enrollment}`);
    return kit.message(text.build());
  },
});
