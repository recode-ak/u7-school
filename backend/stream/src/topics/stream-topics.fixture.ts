import { err } from 'dmg-core';
import type { TopicFailure, TopicOutcome } from './stream-topics.types';

/** Ссылка на тему в тестах порта: `<chat_id>:<thread_id>` (непрозрачная строка). */
export const HANDLE = '-1001234567890:42';

/** Отказ порта с причиной — исход вызова. */
export const refused = (reason: TopicFailure['reason']): TopicOutcome<never> =>
  err({ reason });
