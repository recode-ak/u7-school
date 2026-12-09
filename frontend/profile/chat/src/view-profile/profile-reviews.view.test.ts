import { expect, test } from 'bun:test';
import type { ProfileReviewsScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { action, linesOf, messageOf } from '../profile-view.test-kit';
import { ProfileReviewsView } from './profile-reviews.view';

// Экран «Отзывы» в беседе: тексты — снимки примеров оболочки
// (`open-school-bot.preview.test.ts`); здесь то, чего снимок не различает:
// строка без числа потоков и ряд листания.
// Откуда отзыв и какие чтения — код экрана (`profile-reviews.scode.test.ts`).

type Data = DataOf<typeof ProfileReviewsScreenDef>;

const SINGLE: Data = {
  owner: true,
  review: {
    writtenAt: Date.UTC(2026, 8, 21, 10),
    author: { name: 'Иван Студент', role: 'student' },
    recipient: { name: 'Марина Иванова', role: 'mentor' },
    text: 'Спасибо за разборы кода',
  },
  index: 0,
  total: 1,
  streams: 1,
};

test('потоков в данных нет — «Отзывов: N» без потоков', () => {
  const { streams: _streams, ...withoutStreams } = SINGLE;

  expect(linesOf(ProfileReviewsView, withoutStreams)).toContain('Отзывов: 1');
});

test('«Пред.» и «След.» — одним рядом листания', () => {
  const options = [action('prev'), action('next')];

  const [prev, next] = messageOf(ProfileReviewsView, SINGLE, options).options;

  expect(prev?.row).toBeDefined();
  expect(prev?.row).toBe(next?.row);
});
