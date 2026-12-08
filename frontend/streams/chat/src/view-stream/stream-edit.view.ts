import { StreamEditScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Что правит каждая форма — строки «подпись: значение». */
const WHAT = {
  description:
    'название, место, описание, цель, результат, правила, аудитория и «Дополнительно».',
  start: 'пока идёт набор.',
  key: 'пока поток идёт.',
} as const;

/**
 * Правка потока в беседе: заголовок с названием потока и что правит каждая
 * форма — «Описание», «Дата старта» и «Кодовое слово». Формы и «⬅️ К потоку» —
 * действия экрана; отключённую форму с причиной рисует беседа.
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
      .bold('Дата старта:')
      .text(` ${WHAT.start}`)
      .line()
      .bold('Кодовое слово:')
      .text(` ${WHAT.key}`);
    return kit.message(text.build());
  },
});
