import { describe, expect, test } from 'bun:test';
import { SensitiveMask } from 'dmg-core';
import { WishEvents } from './wish.events';

// Принцип открытых данных (D-124 dmg-core): telegramId адресата открыт.
const mask = new SensitiveMask();

describe('wish: персональные поля без метки F.sensitive', () => {
  test('событие invited: addressee.telegramId не помечен', () => {
    expect(mask.isSensitive(WishEvents.invited.payload, 'telegramId')).toBe(
      false,
    );
  });
});
