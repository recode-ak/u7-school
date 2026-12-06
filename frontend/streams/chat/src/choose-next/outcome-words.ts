import type { StudyOutcomeChangedNotificationDef } from '@u7-scl/ui';
import type { NotificationDataOf } from 'dmg-ui';

type ModuleOutcome = NotificationDataOf<
  typeof StudyOutcomeChangedNotificationDef
>['outcome'];
/** Слова итога по модулю — одни для первого сообщения об итоге и для сообщения о его смене. */
const WORDS: Readonly<Record<ModuleOutcome, string>> = {
  advanced: 'пройден',
  not_advanced: 'пройден, но не освоен',
  unfinished: 'не пройден',
};

/** Слова итога по модулю в сообщениях студенту. */
export class OutcomeWords {
  private constructor() {}

  static of(outcome: ModuleOutcome): string {
    return WORDS[outcome];
  }
}
