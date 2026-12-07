import type { QuestionnaireScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { type ViewOption, ViewRows } from 'dmg-ui/chat-ui';

type Data = DataOf<typeof QuestionnaireScreenDef>;

/** Метки выбранного варианта на кнопке-цифре: одиночный и множественный выбор. */
const SINGLE_MARK = '•';
const MULTIPLE_MARK = '✓';

/**
 * Кнопки экрана «Анкета» в беседе: строки выбора подписаны номерами вариантов
 * (полный текст — в списке сообщения) и собраны в ряд `digits`, «Пред.» и
 * «След.» (в том числе «оставить», `keep`)/«Пропустить» — в ряд `nav`, «Прервать» остаётся отдельно.
 * Автокнопку «Назад» и «Ответить» человеку не показываем: первая увела бы с
 * анкеты без прерывания, второе — текст набирают сразу.
 */
export class QuestionnaireButtons {
  private constructor() {}

  static of(data: Data, options: readonly ViewOption[]): ViewOption[] {
    const shown = options.filter(
      (option) =>
        option.kind !== 'back' &&
        !(option.kind === 'action' && option.name === 'write'),
    );
    const numbered = shown.map((option) =>
      option.kind === 'row'
        ? { ...option, label: QuestionnaireButtons.digit(data, option) }
        : option,
    );
    return [
      ...ViewRows.of(numbered)
        .join('digits', ['pick', 'mark'])
        .join('nav', ['prev', 'next', 'keep', 'skip']).options,
    ];
  }

  /** Подпись цифры: номер варианта по порядку в вопросе и метка выбранного. */
  private static digit(
    data: Data,
    option: Extract<ViewOption, { kind: 'row' }>,
  ): string {
    const options = data.question?.options ?? [];
    const index = options.findIndex((one) => one.code === option.value);
    const number = String(index + 1);
    if (!(data.chosen ?? []).includes(String(option.value))) return number;
    return `${number}${data.question?.kind === 'multiple' ? MULTIPLE_MARK : SINGLE_MARK}`;
  }
}
