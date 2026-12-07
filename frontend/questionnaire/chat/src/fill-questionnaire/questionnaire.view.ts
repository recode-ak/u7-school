import { QuestionnaireScreenDef } from '@u7-scl/ui';
import { ScreenPresenter } from 'dmg-ui/chat-ui';
import { QuestionnaireText } from '../shared/questionnaire-text';

/**
 * «Анкета» в беседе: текст по состоянию, кнопки — из набора показа. «Ответить»
 * не кнопка: текст набирают сразу, а действие остаётся доступным для справки
 * и ввода сообщением.
 */
export const QuestionnaireView = ScreenPresenter.of(QuestionnaireScreenDef, {
  render: (view, kit) => {
    if (view.data === undefined)
      return kit.message(QuestionnaireScreenDef.label);
    const options = kit.options.filter(
      (option) => !('name' in option && option.name === 'write'),
    );
    return kit.message(QuestionnaireText.of(view.data), options);
  },
});
