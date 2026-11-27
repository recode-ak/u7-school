import { ProgramStepScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { ProgramCrumbs } from '../shared/program-crumbs';
import { StepBody } from '../shared/step-body';

/**
 * Карточка шага в беседе: крошки до урока, шаг с местом в уроке и тело —
 * текст с разметкой, блок кода или «📎 имя файла». Тело обрезается по лимиту
 * канала с пометкой в конце (П-9, CH-01); листание шагов даёт вид.
 */
export const ProgramStepView = ScreenPresenter.of(ProgramStepScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(ProgramStepScreenDef.label);
    const step = data.step;
    if (step === undefined) {
      return kit.message('⚠️ Шаг не найден или недоступен');
    }
    const text = ProgramCrumbs.of(
      { level: 'step', title: step.title, position: step.place.position },
      step.crumbs,
    ).write(new TextBuilder());
    const body = StepBody.of(step.body);
    if (!body.empty) body.write(text.paragraph());
    return kit.message(text.build());
  },
});
