import { describe, expect, test } from 'bun:test';
import { PeerReviewController } from './controller';

describe('PeerReviewController (реестр)', () => {
  test('стори: my-reviews (S02), campaign (S03–S06), scope-reviews (S07), reviews-for-me (S08)', () => {
    const controller = new PeerReviewController();

    const names = controller.getStories().map((s) => s.name);

    expect(names.sort()).toEqual([
      'campaign',
      'my-reviews',
      'reviews-for-me',
      'scope-reviews',
    ]);
  });
});
