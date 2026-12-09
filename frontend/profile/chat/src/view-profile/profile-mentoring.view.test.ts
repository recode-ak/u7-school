import { expect, test } from 'bun:test';
import type { ProfileMentoringScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { linesOf } from '../profile-view.test-kit';
import { ProfileMentoringView } from './profile-mentoring.view';

// Окно «Менторство» в беседе: тексты окна — снимки примеров оболочки
// (`open-school-bot.preview.test.ts`); здесь только случай без потоков, у
// которого примера нет. Что попадает в данные — код окна
// (`profile-mentoring.scode.test.ts`).

type Data = DataOf<typeof ProfileMentoringScreenDef>;

const NOTHING: Data = {
  total: 0,
  byStatus: [],
  outcomes: [],
  streams: { rows: [], more: 0 },
};

test('нет потоков — только заголовок и «Потоков пока нет.»', () => {
  expect(linesOf(ProfileMentoringView, NOTHING)).toEqual([
    '🧑‍🏫 Менторство',
    'Потоков пока нет.',
  ]);
});
