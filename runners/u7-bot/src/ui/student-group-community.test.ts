import { describe, expect, test } from 'bun:test';
import { STUDENT_GROUP_KEY } from '@u7-scl/domain/stream/contract';
import { StudentGroupCommunity } from './student-group-community';

// Порты перевода `Communities` для группы студентов школы (П-1 Ф6 трека
// streams-dmg-ui): ключ `students` — только у handle группы студентов,
// личность Telegram ↔ uuid делегирует `TelegramPeople`. Других групп и
// ключей класс не знает.

const HANDLE = '-100987654321';
const OTHER = '-100123456789';
const UUID = '00000000-0000-4000-8000-0000000a0001';
const MEMBER = '1003';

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
  new StudentGroupCommunity(HANDLE, telegram);

describe('StudentGroupCommunity: ключ и группа', () => {
  test('keyOf: группа студентов → ключ `students` из контракта домена', async () => {
    expect(await communityWith().keyOf(HANDLE)).toBe(STUDENT_GROUP_KEY);
    expect(STUDENT_GROUP_KEY).toBe('students');
  });

  test.each([
    ['группа сообщества школы', OTHER],
    ['соседний id', '-100987654322'],
    ['id с обратным знаком', '100987654321'],
    ['пустой handle', ''],
  ])('keyOf: %s — ключа нет', async (_, handle) => {
    expect(await communityWith().keyOf(handle)).toBeUndefined();
  });

  test('handleOf: ключ `students` → группа студентов', async () => {
    expect(await communityWith().handleOf(STUDENT_GROUP_KEY)).toBe(HANDLE);
  });

  test.each([
    ['ключ школы', 'school'],
    ['прочий ключ', 'streams'],
    ['пустой ключ', ''],
  ])('handleOf: %s — группы нет', async (_, key) => {
    expect(await communityWith().handleOf(key)).toBeUndefined();
  });
});

describe('StudentGroupCommunity: личность Telegram ↔ uuid', () => {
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
