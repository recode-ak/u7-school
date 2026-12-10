import type { ModuleOutcome } from './module-outcome-words.types';

/**
 * Слова итога по модулю — одно место для всех модулей фронта: строки
 * состояния записи, сообщения студенту об итоге и его смене, исходы на
 * карточке человека.
 *
 * @see ./module-outcome-words.test.ts
 */
export class ModuleOutcomeWords {
  private static readonly WORDS: Readonly<Record<ModuleOutcome, string>> = {
    advanced: 'пройден',
    not_advanced: 'пройден, но не освоен',
    unfinished: 'не пройден',
  };

  private constructor() {}

  static of(outcome: ModuleOutcome): string {
    return ModuleOutcomeWords.WORDS[outcome];
  }
}
