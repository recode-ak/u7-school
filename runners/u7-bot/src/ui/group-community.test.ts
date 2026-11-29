import { describe, expect, test } from 'bun:test';
import { STUDENT_GROUP_KEY } from '@u7-scl/domain/stream/contract';
import type { UserCommunity } from '@u7-scl/domain/user/contract';
import { type CommunityKey, GroupCommunity } from './group-community';

// Порты перевода `Communities`: ключ домена у группы сообщества, личность
// Telegram ↔ uuid делегирует `TelegramPeople`. Ключ приходит параметром —
// школа и группа студентов школы отличаются только им.

const HANDLE = '-100987654321';
const OTHER = '-100123456789';
const UUID = '00000000-0000-4000-8000-0000000a0001';
const MEMBER = '1003';

/** Ключи двух групп: школы (`user`) и группы студентов школы (`stream`). */
const KEYS: readonly [CommunityKey, string][] = [
  ['school', 'ключ школы'],
  [STUDENT_GROUP_KEY, 'ключ группы студентов'],
];

/** Группы, которые ключа этой группы не получают. */
const FOREIGN_HANDLES: readonly [string, string][] = [
  ['группа сообщества школы', OTHER],
  ['соседний id', '-100987654322'],
  ['id с обратным знаком', '100987654321'],
  ['пустой handle', ''],
];

/** Ключи, которые группы этой группы не получают: в том числе ключ соседней. */
const foreignKeys = (key: CommunityKey): readonly [string, string][] => [
  [
    key === 'school' ? 'ключ группы студентов' : 'ключ школы',
    key === 'school' ? STUDENT_GROUP_KEY : 'school',
  ],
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

const communityWith = (key: CommunityKey, telegram = peopleStub()) =>
  new GroupCommunity(HANDLE, key, telegram);

describe.each(KEYS)('GroupCommunity: %s (%s)', (key) => {
  describe('ключ и группа', () => {
    test('keyOf: своя группа → ключ домена', async () => {
      expect(await communityWith(key).keyOf(HANDLE)).toBe(key);
    });

    test.each(FOREIGN_HANDLES)('keyOf: %s — ключа нет', async (_, handle) => {
      expect(await communityWith(key).keyOf(handle)).toBeUndefined();
    });

    test('handleOf: свой ключ → группа', async () => {
      expect(await communityWith(key).handleOf(key)).toBe(HANDLE);
    });

    test.each(foreignKeys(key))(
      'handleOf: %s — группы нет',
      async (_, foreign) => {
        expect(await communityWith(key).handleOf(foreign)).toBeUndefined();
      },
    );
  });

  describe('личность Telegram ↔ uuid', () => {
    test('people делегирует uuidOf: известный — uuid, неизвестный — undefined', async () => {
      const telegram = peopleStub();
      const community = communityWith(key, telegram);

      expect(await community.people(MEMBER)).toBe(UUID);
      expect(await community.people('424242')).toBeUndefined();
      expect(telegram.calls).toEqual([`uuidOf ${MEMBER}`, 'uuidOf 424242']);
    });

    test('members делегирует peerOf: известный — личный чат, неизвестный — undefined', async () => {
      const telegram = peopleStub();
      const community = communityWith(key, telegram);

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

// Ключ школы — литерал типа `UserCommunity`: проверка, что он не разошёлся с контрактом.
const SCHOOL_KEY: UserCommunity = 'school';

describe('GroupCommunity: ключи домена', () => {
  test('ключи групп — из контрактов `user` и `stream`', () => {
    expect([SCHOOL_KEY, STUDENT_GROUP_KEY]).toEqual(['school', 'students']);
  });
});
