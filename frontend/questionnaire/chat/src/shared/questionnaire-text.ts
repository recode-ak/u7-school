import type { QuestionnaireScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import {
  type FormattedText,
  type LengthUnit,
  TextBuilder,
  TextTrimmer,
} from 'dmg-ui/chat-ui';

type Data = DataOf<typeof QuestionnaireScreenDef>;
type Question = NonNullable<Data['question']>;

/** Запасная фраза приглашения: пул текста не дал. */
const INVITE_FALLBACK = 'Ответь на несколько вопросов.';

const SINGLE_HINT = 'Одиночный выбор — нажми номер.';
const MULTIPLE_HINT = 'Можно несколько — отметь номера и нажми «След.».';
const TEXT_HINT = 'Напиши ответ сообщением.';
const CLARIFY_FALLBACK = 'Уточни, что именно, — напиши сообщением.';

/** Предел показа уточнения у варианта и прежнего текстового ответа, в единице мессенджера. */
const CLARIFICATION_LIMIT = 80;
const PREVIOUS_ANSWER_LIMIT = 200;

/**
 * Тексты экрана «Анкета» в беседе: приглашение, вопрос с подсказкой по виду
 * ответа, итог, закрытая анкета. Состояние выбирают статус, параметр `intro`
 * и вид вопроса. Длинные уточнение и прежний ответ режутся целыми графемами
 * в единице мессенджера (`unit`).
 */
export class QuestionnaireText {
  private constructor() {}

  static of(data: Data, unit: LengthUnit): FormattedText {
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
      QuestionnaireText.addOptions(text, data, question, unit);
      QuestionnaireText.addPreviousText(text, question, unit);
      text.paragraph().italic(QuestionnaireText.hint(question));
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

  /** Список вариантов: «N. ( )»/«N. (•)» у одиночного, «N. [ ]»/«N. [x]» у множественного; у выбранного «Другое» — уточнение. */
  private static addOptions(
    text: TextBuilder,
    data: Data,
    question: Question,
    unit: LengthUnit,
  ): void {
    if (question.kind === 'text' || question.options.length === 0) return;
    const multiple = question.kind === 'multiple';
    const chosen = data.chosen ?? [];
    text.paragraph();
    question.options.forEach((option, index) => {
      const picked = chosen.includes(option.code);
      const mark = multiple ? (picked ? '[x]' : '[ ]') : picked ? '(•)' : '( )';
      if (index > 0) text.line();
      text.text(`${index + 1}. ${mark} ${option.label}`);
      const clarification = question.answer?.codes.includes(option.code)
        ? question.answer.text
        : undefined;
      if (picked && option.withText === true && clarification !== undefined) {
        text.text(
          `: «${QuestionnaireText.cut(clarification, CLARIFICATION_LIMIT, unit)}»`,
        );
      }
    });
  }

  /** Прежний ответ текстового вопроса, обрезанный. */
  private static addPreviousText(
    text: TextBuilder,
    question: Question,
    unit: LengthUnit,
  ): void {
    if (question.kind !== 'text' || question.answer?.text === undefined) return;
    text
      .paragraph()
      .text(
        `Твой прежний ответ: «${QuestionnaireText.cut(question.answer.text, PREVIOUS_ANSWER_LIMIT, unit)}»`,
      );
  }

  /** Приписка: шаг уточнения вытесняет приписку вида. */
  private static hint(question: Question): string {
    if (question.clarifying === true) {
      const asked = question.options.find(
        (option) =>
          option.withText === true &&
          question.answer?.codes.includes(option.code),
      );
      return asked === undefined
        ? CLARIFY_FALLBACK
        : `Ты выбрал «${asked.label}». ${CLARIFY_FALLBACK}`;
    }
    if (question.kind === 'multiple') return MULTIPLE_HINT;
    return question.kind === 'text' ? TEXT_HINT : SINGLE_HINT;
  }

  private static cut(value: string, max: number, unit: LengthUnit): string {
    return new TextTrimmer({ max, unit }).trimString(value);
  }
}
