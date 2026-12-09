import { describe, expect, test } from 'bun:test';
import { StudyOutcomeText } from './study-outcome-text';

// Слова исхода участия в потоке на карточке человека: статус участника, а у
// ушедшего — ещё и причина ухода («сам», «ментором», «за бездействие»).
// Ушёл без записанной причины — просто «ушёл».

describe('StudyOutcomeText — слова исхода', () => {
  test.each([
    ['enrolled', undefined, 'зачислен'],
    ['active', undefined, 'учится'],
    ['advanced', undefined, 'пройден'],
    ['not_advanced', undefined, 'пройден, но не освоен'],
    ['unfinished', undefined, 'не пройден'],
    ['abandoned', 'voluntary', 'ушёл сам'],
    ['abandoned', 'by_mentor', 'снят ментором'],
    ['abandoned', 'inactivity', 'снят за бездействие'],
    ['abandoned', undefined, 'ушёл'],
  ] as const)('%s + причина %s — «%s»', (status, cause, words) => {
    expect(StudyOutcomeText.of({ status, cause })).toBe(words);
  });
});
