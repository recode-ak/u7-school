import { describe, expect, test } from 'bun:test';
import { SchoolRoster } from './school-roster';

// Роли людей в школе по спискам сборки (менторы и организаторы) и ссылка школы
// на группу студентов — третий аргумент конструктора, из
// `school.studentGroup.inviteUrl`.

const MENTOR = '11111111-1111-4111-8111-111111111111';
const ORGANIZER = '22222222-2222-4222-8222-222222222222';
const BOTH = '33333333-3333-4333-8333-333333333333';
const STRANGER = '44444444-4444-4444-8444-444444444444';

const roster = new SchoolRoster([MENTOR, BOTH], [ORGANIZER, BOTH]);

describe('SchoolRoster.rolesOf', () => {
  test('ментор из списка — MENTOR', () => {
    expect(roster.rolesOf(MENTOR)).toEqual(['MENTOR']);
  });

  test('организатор из списка — ORGANIZER', () => {
    expect(roster.rolesOf(ORGANIZER)).toEqual(['ORGANIZER']);
  });

  test('в обоих списках — обе роли', () => {
    expect([...roster.rolesOf(BOTH)].sort()).toEqual(['MENTOR', 'ORGANIZER']);
  });

  test('посторонний — без ролей', () => {
    expect(roster.rolesOf(STRANGER)).toEqual([]);
  });
});

describe('SchoolRoster.organizerIds', () => {
  test('организаторы школы в порядке списка', () => {
    expect(roster.organizerIds()).toEqual([ORGANIZER, BOTH]);
  });
});

describe('SchoolRoster.groupInviteUrl', () => {
  test('ссылка задана — отдаётся как есть', () => {
    const withLink = new SchoolRoster([], [], 'https://t.me/+studentInvite');

    expect(withLink.groupInviteUrl()).toBe('https://t.me/+studentInvite');
  });

  test('ссылки нет — undefined', () => {
    expect(roster.groupInviteUrl()).toBeUndefined();
  });
});
