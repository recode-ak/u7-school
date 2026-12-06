import { ProgramStepScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, ViewRows } from 'dmg-ui/chat-ui';
import { StepCardText } from './step-card-text';

/**
 * Карточка шага программы в беседе — только материал: текст карточки общий с
 * шагом занятия (`StepCardText.program`, без строк о занятии); листание и
 * «К уроку» даёт вид рядами.
 */
export const ProgramStepView = ScreenPresenter.of(ProgramStepScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(ProgramStepScreenDef.label);
    if (data.step === undefined) {
      return kit.message('⚠️ Шаг не найден или недоступен');
    }
    return kit.message(
      StepCardText.program(data.step).build(),
      ViewRows.of(kit.options)
        .join('pages', ['prev', 'next'])
        .join('up', ['toLesson', 'toProgram']).options,
    );
  },
});
