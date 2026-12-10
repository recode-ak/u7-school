import { describe, expect, it } from 'bun:test';
import type { UserView } from '@u7-scl/domain/user/contract';
import { userSubject } from '@u7-scl/domain/user/testing';
import { allowed } from 'dmg-core';
import { StreamAr } from '../stream/stream.ar';
import {
  MENTOR,
  OTHER_MENTOR,
  stored as streamStored,
} from '../stream/stream.fixture';
import { StudentAr } from './student.ar';
import { stored, USER } from './student.fixture';
import { StudentPolicy } from './student.policy';

// Перенос `policy.test.ts` (canViewProgress, canCompleteStep, canManageStudent)
// на Policy по Def (TST-02). Субъект — `UserAr` через `userSubject`.
// `canCompleteStep` теперь действует: `isSelf` — для завершения шага и выхода.

const who = (uuid: string, ...roles: UserView['roles']) =>
  userSubject({ uuid, roles });
const student = StudentAr.restore(stored('active'));
const stream = StreamAr.restore(streamStored('active'));
const ctx = { student, stream };

const {
  isSelf,
  canComplete,
  canMarkAbandoned,
  canReinstate,
  canDecideRequest,
} = StudentPolicy.rules;

// `isSelf` роль не читает: владелец — allowed, чужой (ментор потока) и админ —
// denied. Админ и сам студент — роли, которые пропускает соседнее правило, —
// отдельной строкой в каждом правиле, которое их не пропускает: `canComplete`,
// `canMarkAbandoned` (сам студент — denied), `canReinstate`, `canDecideRequest`
// (`mentorOnly`: админ-не-ментор и сам студент — denied).
// Статус записи правила не читает, текст отказа (`denyMessage`) — объявление.
describe('StudentPolicy.isSelf', () => {
  it('владелец записи — allowed', () => {
    expect(isSelf.evaluate(who(USER, 'GUEST'), { student })).toEqual(allowed);
  });

  it('не владелец (даже ментор потока) — denied', () => {
    expect(isSelf.evaluate(who(MENTOR, 'GUEST'), { student })).toMatchObject({
      allowed: false,
      rule: 'isSelf',
    });
  });

  it('админ, не владелец — denied', () => {
    expect(
      isSelf.evaluate(who(OTHER_MENTOR, 'ADMIN'), { student }),
    ).toMatchObject({ allowed: false, rule: 'isSelf' });
  });
});

describe.each([
  ['canComplete', canComplete],
  ['canMarkAbandoned', canMarkAbandoned],
] as const)('StudentPolicy.%s', (name, rule) => {
  it('ментор потока — allowed', () => {
    expect(rule.evaluate(who(MENTOR, 'GUEST'), ctx)).toEqual(allowed);
  });

  it('админ, не ментор потока — allowed', () => {
    expect(rule.evaluate(who(OTHER_MENTOR, 'ADMIN'), ctx)).toEqual(allowed);
  });

  it('ментор чужого потока — denied', () => {
    expect(rule.evaluate(who(OTHER_MENTOR, 'GUEST'), ctx)).toMatchObject({
      allowed: false,
      rule: name,
    });
  });

  it('сам студент, не ментор и не админ — denied', () => {
    expect(rule.evaluate(who(USER, 'GUEST'), ctx)).toMatchObject({
      allowed: false,
      rule: name,
    });
  });
});

describe.each([
  ['canReinstate', canReinstate],
  ['canDecideRequest', canDecideRequest],
] as const)('StudentPolicy.%s — только ментор потока', (name, rule) => {
  it('ментор потока — allowed', () => {
    expect(rule.evaluate(who(MENTOR, 'GUEST'), ctx)).toEqual(allowed);
  });

  it('админ, не ментор потока — denied', () => {
    expect(rule.evaluate(who(OTHER_MENTOR, 'ADMIN'), ctx)).toMatchObject({
      allowed: false,
      rule: name,
    });
  });

  it('сам студент — denied', () => {
    expect(rule.evaluate(who(USER, 'GUEST'), ctx)).toMatchObject({
      allowed: false,
      rule: name,
    });
  });
});
