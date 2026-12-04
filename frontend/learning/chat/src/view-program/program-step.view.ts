import { ProgramStepScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { ProgramCrumbs } from '../shared/program-crumbs';
import { ProgressBar } from '../shared/progress-bar';
import { StepBody } from '../shared/step-body';
import { StepStatus } from '../shared/step-status';

/**
 * Карточка шага в беседе: крошки до урока, шаг с местом в уроке и тело —
 * текст с разметкой, блок кода или «📎 имя файла». Студенту между крошками и
 * телом — статус шага и полоса урока (Р3-4); у ментора и гостя их нет. Тело
 * обрезается по лимиту канала с пометкой в конце (CH-01); листание шагов даёт
 * вид. Отказы «Выполнено» — своя причина человеку (Р3-6, R10), а не текст
 * домена.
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
    if (step.status !== undefined) {
      text.line().text(StepStatus.of(step.status).text);
    }
    if (step.lessonProgress !== undefined) {
      text
        .line()
        .text(
          `📊 Прогресс урока: ${ProgressBar.of(step.lessonProgress.completed, step.lessonProgress.total).text}`,
        );
    }
    const body = StepBody.of(step.body);
    if (!body.empty) body.write(text.paragraph());
    return kit.message(text.build());
  },
  caught: {
    STUDENT_STUDY_CLOSED:
      '🔒 Учёба в этом потоке уже закончена — шаг отметить нельзя. Программу можно читать.',
    STUDENT_STEP_NOT_CURRENT:
      'Отметить можно только текущий шаг — открой его и отметь там.',
  },
});
