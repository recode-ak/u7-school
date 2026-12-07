import type { QuestionnaireScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { type FormattedText, TextBuilder } from 'dmg-ui/chat-ui';

type Data = DataOf<typeof QuestionnaireScreenDef>;

/** Запасная фраза приглашения: пул текста не дал. */
const INVITE_FALLBACK = 'Ответь на несколько вопросов.';

const MULTIPLE_HINT = 'Отметь подходящие варианты и нажми «След.».';
const TEXT_HINT = 'Напиши ответ сообщением.';

/**
 * Тексты экрана «Анкета» в беседе: приглашение, вопрос с подсказкой по виду
 * ответа, итог, закрытая анкета. Состояние выбирают статус, параметр `intro`
 * и вид вопроса.
 */
export class QuestionnaireText {
  private constructor() {}

  static of(data: Data): FormattedText {
    const text = new TextBuilder();
    const { question } = data;
    if (
      data.status === 'invited' ||
      (data.status === 'in_progress' && data.intro === true)
    ) {
      text
        .bold('📋 Анкета')
        .paragraph()
        .text(data.inviteText ?? INVITE_FALLBACK);
      if (data.whyText !== undefined) text.paragraph().text(data.whyText);
    } else if (data.status === 'in_progress' && question !== undefined) {
      text
        .bold(`Вопрос ${question.index} из ${question.total}`)
        .paragraph()
        .text(question.text);
      if (question.kind === 'multiple') text.paragraph().text(MULTIPLE_HINT);
      if (question.kind === 'text') text.paragraph().text(TEXT_HINT);
    } else if (data.status === 'completed') {
      text.bold('✅ Анкета завершена');
      if (data.completionText !== undefined) {
        text.paragraph().text(data.completionText);
      }
    } else {
      text.bold('⏹ Анкета прервана');
    }
    return text.build();
  }
}
