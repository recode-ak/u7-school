import { StreamProgramScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { ProgramMarks } from '../shared/program-marks';

/**
 * Программа модуля в беседе (D-UI-108): проекты строками — номер, статус у
 * студента и число уроков; кнопки перехода даёт вид (`row` действия),
 * «Назад» — беседа. Пустой снимок потока — отметка вместо списка.
 */
export const StreamProgramView = ScreenPresenter.of(StreamProgramScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamProgramScreenDef.label);
    if (data.projects.length === 0) {
      return kit.message('⚠️ Программа пока не загружена.');
    }
    const lines = data.projects.map((row, index) =>
      ProgramMarks.row(index + 1, row),
    );
    const text = ProgramMarks.write(
      new TextBuilder().bold('📖 Программа модуля'),
      'Проекты модуля',
      lines,
    );
    return kit.message(text.build());
  },
});
