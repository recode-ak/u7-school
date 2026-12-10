import { QuestionnaireScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, ViewRows } from 'dmg-ui/chat-ui';
import { QuestionnaireText } from '../shared/questionnaire-text';

/**
 * «Анкета» в беседе: текст по состоянию; варианты вопроса — выбор из списка
 * номерами (D-UI-159 `dmg-ui`): список — в тексте после вопроса, цифры —
 * кнопками, набранная цифра — ответ. «Пред.», «След.» и «Пропустить» — ряд
 * `nav`. Автокнопку «Назад» и «Ответить» человеку не показываем: первая увела
 * бы с анкеты без прерывания, второе — текст набирают сразу. Следа в истории
 * нет: нажатия правят сообщение на месте.
 */
export const QuestionnaireView = ScreenPresenter.of(QuestionnaireScreenDef, {
  choices: { pick: 'numbers', mark: 'numbers' },
  render: (view, kit) => {
    // Данных нет — анкета не загружена (отказ чтения): идущую анкету «Назад»
    // не покидает только в норме, а здесь без автокнопки человек застрял бы.
    if (view.data === undefined)
      return kit.message(QuestionnaireScreenDef.label);
    const list = [kit.choices('pick'), kit.choices('mark')]
      .filter((block) => block !== '')
      .join('\n');
    const shown = kit.options.filter(
      (option) =>
        option.kind !== 'back' &&
        !(option.kind === 'action' && option.name === 'write'),
    );
    return kit.message(
      QuestionnaireText.of(
        view.data,
        kit.capabilities.textWithOptions.unit,
        list,
      ),
      ViewRows.of(shown).join('nav', ['prev', 'next', 'keep', 'skip']).options,
    );
  },
});
