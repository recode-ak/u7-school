import { describe, expect, it } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import { GetReviewOccasionsUcDef } from './get-review-occasions.uc';

describe('GetReviewOccasionsUcDef', () => {
  it('запрос пользователя, открытый всем', () => {
    expect(normalize(GetReviewOccasionsUcDef)).toMatchObject({
      name: 'getReviewOccasions',
      type: 'query',
    });
  });
});
