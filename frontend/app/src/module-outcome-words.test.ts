import { expect, test } from 'bun:test';
import { ModuleOutcomeWords } from './module-outcome-words';

// Слова итога по модулю — единственный владелец таблицы; модули фронта
// подставляют их в свои фразы, а фразы держат снимки примеров.

test.each([
  ['advanced', 'пройден'],
  ['not_advanced', 'пройден, но не освоен'],
  ['unfinished', 'не пройден'],
] as const)('%s — «%s»', (outcome, words) => {
  expect(ModuleOutcomeWords.of(outcome)).toBe(words);
});
