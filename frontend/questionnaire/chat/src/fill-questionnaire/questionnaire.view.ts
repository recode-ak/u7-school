import { QuestionnaireScreenDef } from '@u7-scl/ui';
import { ScreenPresenter } from 'dmg-ui/chat-ui';
import { QuestionnaireButtons } from '../shared/questionnaire-buttons';
import { QuestionnaireText } from '../shared/questionnaire-text';

/**
 * «Анкета» в беседе: текст по состоянию, кнопки — из набора показа
 * (`QuestionnaireButtons`). Следа в истории нет: нажатия правят сообщение на
 * месте. «Ответить» не кнопка, а действие остаётся для справки и ввода текста.
 */
export const QuestionnaireView = ScreenPresenter.of(QuestionnaireScreenDef, {
  render: (view, kit) => {
    // Данных нет — анкета не загружена (отказ чтения): идущую анкету «Назад»
    // не покидает только в норме, а здесь без автокнопки человек застрял бы.
    if (view.data === undefined)
      return kit.message(QuestionnaireScreenDef.label);
    return kit.message(
      QuestionnaireText.of(view.data, kit.capabilities.textWithOptions.unit),
      QuestionnaireButtons.of(view.data, kit.options),
    );
  },
});
