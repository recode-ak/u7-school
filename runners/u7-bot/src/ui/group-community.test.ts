import { describe, expect, test } from 'bun:test';
import { STUDENT_GROUP_KEY } from '@u7-scl/domain/stream/contract';
import { GroupCommunity } from './group-community';

// Порты перевода `Communities`: ключ домена у группы студентов, личность
// Telegram ↔ uuid делегирует `TelegramPeople`. Ключ приходит параметром.

const HANDLE = '-100987654321';
const OTHER = '-100123456789';
const UUID = '00000000-0000-4000-8000-0000000a0001';
const MEMBER = '1003';

/** Группы, которые ключа этой группы не получают. */
const FOREIGN_HANDLES: readonly [string, string][] = [
  ['другая группа', OTHER],
  ['пустой handle', ''],
];

/** Ключи, которые группы этой группы не получают. */
const FOREIGN_KEYS: readonly [string, string][] = [
  ['прочий ключ', 'streams'],
  ['пустой ключ', ''],
];

/** Подставной `TelegramPeople`: вызовы записываются, ответ — по таблице. */
const peopleStub = () => {
  const calls: string[] = [];
  return {
    calls,
    uuidOf: async (sender: string) => {
      calls.push(`uuidOf ${sender}`);
      return sender === MEMBER ? UUID : undefined;
    },
    peerOf: async (uuid: string) => {
      calls.push(`peerOf ${uuid}`);
      return uuid === UUID ? MEMBER : undefined;
    },
  };
};

const communityWith = (telegram = peopleStub()) =>
  new GroupCommunity(HANDLE, STUDENT_GROUP_KEY, telegram);

describe('GroupCommunity: группа студентов', () => {
  describe('ключ и группа', () => {
    test('keyOf: своя группа → ключ домена', async () => {
      expect(await communityWith().keyOf(HANDLE)).toBe(STUDENT_GROUP_KEY);
    });

    test.each(FOREIGN_HANDLES)('keyOf: %s — ключа нет', async (_, handle) => {
      expect(await communityWith().keyOf(handle)).toBeUndefined();
    });

    test('handleOf: свой ключ → группа', async () => {
      expect(await communityWith().handleOf(STUDENT_GROUP_KEY)).toBe(HANDLE);
    });

    test.each(FOREIGN_KEYS)('handleOf: %s — группы нет', async (_, foreign) => {
      expect(await communityWith().handleOf(foreign)).toBeUndefined();
    });
  });

  describe('личность Telegram ↔ uuid', () => {
    test('people делегирует uuidOf: известный — uuid, неизвестный — undefined', async () => {
      const telegram = peopleStub();
      const community = communityWith(telegram);

      expect(await community.people(MEMBER)).toBe(UUID);
      expect(await community.people('424242')).toBeUndefined();
      expect(telegram.calls).toEqual([`uuidOf ${MEMBER}`, 'uuidOf 424242']);
    });

    test('members делегирует peerOf: известный — личный чат, неизвестный — undefined', async () => {
      const telegram = peopleStub();
      const community = communityWith(telegram);

      expect(await community.members(UUID)).toBe(MEMBER);
      expect(
        await community.members('00000000-0000-4000-8000-0000000a0999'),
      ).toBe(undefined);
      expect(telegram.calls).toEqual([
        `peerOf ${UUID}`,
        'peerOf 00000000-0000-4000-8000-0000000a0999',
      ]);
    });
  });
});
