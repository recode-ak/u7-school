import { describe, expect, it } from 'bun:test';
import { toJsonSchema } from 'dmg-core';
import { CreateReviewUcDef } from './uc/create-review.uc';

// Смысл текста отзыва (D-119) в JSON Schema входа (MAN-03); подпись,
// подсказку и сообщения закрепляет форма в `frontend/peer-review/logic`.

describe('смысл текста отзыва в JSON Schema входа (MAN-03)', () => {
  type Property = Record<string, unknown>;

  it('createReview: подпись и подсказка непустые, метки sensitive нет, примера нет', () => {
    const properties = (
      toJsonSchema(CreateReviewUcDef.input) as {
        properties: Record<string, Property>;
      }
    ).properties;
    const text = properties.text;

    expect(text?.title).toBeString();
    expect(text?.title).not.toBe('');
    expect(text?.hint).toBeString();
    expect(text?.hint).not.toBe('');
    expect(text).not.toHaveProperty('sensitive');
    expect(text).not.toHaveProperty('examples');
  });
});
