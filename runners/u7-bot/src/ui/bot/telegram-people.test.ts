import { describe, expect, mock, test } from 'bun:test';
import { GuestCaller, UserCaller } from 'dmg-core';
import { testUuid } from 'dmg-core/testing';
import { TelegramPeople } from './telegram-people';

// Личность и собеседник беседы: telegramId отправителя ↔ uuid человека.

const UUID = testUuid(1);
const KNOWN_TG = 1001;

const person = new UserCaller({
  uuid: UUID,
  view: () => ({ telegramId: KNOWN_TG }),
} as never);

const setup = () => {
  const resolveByTelegramId = mock(async (telegramId: number) =>
    telegramId === KNOWN_TG ? person : new GuestCaller(),
  );
  const resolve = mock(async (uuid: string | undefined) =>
    uuid === UUID ? person : new GuestCaller(),
  );
  const people = new TelegramPeople(
    { resolve, resolveByTelegramId } as never,
    'dmg-ui-dialog',
  );
  return { people, resolve, resolveByTelegramId };
};

describe('TelegramPeople', () => {
  test('uuidOf известного отправителя — uuid человека', async () => {
    const { people } = setup();

    expect(await people.uuidOf(String(KNOWN_TG))).toBe(UUID);
  });

  test('uuidOf гостя — undefined', async () => {
    const { people } = setup();

    expect(await people.uuidOf('424242')).toBeUndefined();
  });

  test('uuidOf нецифрового отправителя — undefined без вызова резолвера', async () => {
    const { people, resolveByTelegramId } = setup();

    expect(await people.uuidOf('abc')).toBeUndefined();
    expect(resolveByTelegramId).not.toHaveBeenCalled();
  });

  test('uuidOf отправителя вне безопасного целого — undefined без вызова резолвера', async () => {
    const { people, resolveByTelegramId } = setup();

    expect(await people.uuidOf('12345678901234567890')).toBeUndefined();
    expect(resolveByTelegramId).not.toHaveBeenCalled();
  });

  test('peerOf известного человека — telegramId строкой', async () => {
    const { people } = setup();

    expect(await people.peerOf(UUID)).toBe(String(KNOWN_TG));
  });

  test('peerOf неизвестного uuid — undefined', async () => {
    const { people } = setup();

    expect(await people.peerOf(testUuid(9))).toBeUndefined();
  });
});
