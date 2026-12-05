import { ProgramStepScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, ViewRows } from 'dmg-ui/chat-ui';
import { StepCardText } from './step-card-text';

/**
 * Карточка шага программы в беседе — чтение: текст карточки общий с шагом
 * занятия (`StepCardText`); листание, «К уроку» и вход в занятие даёт вид.
 * Отказ «Начать занятие» у закрытой записи — своя причина человеку.
 */
export const ProgramStepView = ScreenPresenter.of(ProgramStepScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(ProgramStepScreenDef.label);
    if (data.step === undefined) {
      return kit.message('⚠️ Шаг не найден или недоступен');
    }
    return kit.message(
      StepCardText.of(data.step).build(),
      ViewRows.of(kit.options)
        .join('pages', ['prev', 'next'])
        .join('up', ['toLesson', 'toProgram']).options,
    );
  },
  caught: {
    STUDENT_STUDY_CLOSED:
      '🔒 Учёба в этом потоке уже закончена — занятие не начать. Программу можно читать.',
  },
});
