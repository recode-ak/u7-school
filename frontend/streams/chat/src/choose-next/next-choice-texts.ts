import { STREAM_NEXT_TEXTS } from '@u7-scl/ui';
import { DayText } from '../shared/day-text';

/** Выбор выпускника после потока. */
export type NextPreference = keyof typeof STREAM_NEXT_TEXTS.preference;

/** Что знает экран о последствиях: следующий модуль и срок темы. */
type Facts = {
  readonly nextModuleTitle?: string;
  readonly isLastModule?: true;
  readonly topicRemovalDay?: string;
};

/**
 * Последствие каждого выбора «Что дальше?» одной фразой — общее у экрана
 * выбора (строки под кнопками) и его итога («Что дальше:»). Тексты —
 * `STREAM_NEXT_TEXTS.consequence`, день удаления темы — по `DayText`.
 */
export class NextChoiceTexts {
  private constructor(private readonly facts: Facts) {}

  static of(facts: Facts): NextChoiceTexts {
    return new NextChoiceTexts(facts);
  }

  /** Последствие выбора `preference`. */
  consequence(preference: NextPreference): string {
    const texts = STREAM_NEXT_TEXTS.consequence;
    const { facts } = this;
    if (preference === 'wants_repeat') return texts.repeat;
    if (preference === 'undecided') {
      return texts.undecided(
        facts.topicRemovalDay === undefined
          ? undefined
          : DayText.format(facts.topicRemovalDay),
      );
    }
    return facts.isLastModule
      ? texts.lastModule
      : texts.next(facts.nextModuleTitle);
  }
}
