import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import { UserAr } from './user.ar';
import { stored, T1 } from './user.fixture';
import { UserCommunityName, type UserRole } from './user.state';

// Сообщество (Ф7): ключ → роль решает домен; добавление и снятие роли
// наследуют идемпотентность `addRole`/`removeRole` (см. user.ar.test.ts).

const restore = (...roles: UserRole[]) => UserAr.restore(stored({ roles }));

describe('UserCommunityName', () => {
  it('ключ school допустим', () => {
    expect(v.safeParse(UserCommunityName, 'school').success).toBe(true);
  });

  it.each(['', 'other', 'SUBSCRIBER', 'School'])(
    'ключ %j вне списка — отсечён схемой',
    (key) => {
      expect(v.safeParse(UserCommunityName, key).success).toBe(false);
    },
  );
});

describe('UserAr.joinCommunity', () => {
  it('school: гость получает SUBSCRIBER, version и updatedAt обновлены', () => {
    const ar = restore('GUEST');
    expectOk(ar.joinCommunity('school', T1));
    expect(ar.snapshot()).toEqual({
      ...stored({ roles: ['GUEST', 'SUBSCRIBER'] }),
      updatedAt: T1,
      version: 1,
    });
  });

  it('повтор — ok без изменений: version и updatedAt те же', () => {
    const ar = restore('SUBSCRIBER');
    expectOk(ar.joinCommunity('school', T1));
    expect(ar.snapshot()).toEqual(stored({ roles: ['SUBSCRIBER'] }));
  });

  it('прочие роли сохраняются, SUBSCRIBER добавляется последним', () => {
    const ar = restore('MENTOR', 'AUTHOR');
    expectOk(ar.joinCommunity('school', T1));
    expect(ar.snapshot().roles).toEqual(['MENTOR', 'AUTHOR', 'SUBSCRIBER']);
  });
});

describe('UserAr.leaveCommunity', () => {
  it('school: снимается только SUBSCRIBER, остальные роли целы', () => {
    const ar = restore('MENTOR', 'SUBSCRIBER');
    expectOk(ar.leaveCommunity('school', T1));
    expect(ar.snapshot()).toEqual({
      ...stored({ roles: ['MENTOR'] }),
      updatedAt: T1,
      version: 1,
    });
  });

  it('единственная роль SUBSCRIBER снята — остаётся GUEST', () => {
    const ar = restore('SUBSCRIBER');
    expectOk(ar.leaveCommunity('school', T1));
    expect(ar.snapshot().roles).toEqual(['GUEST']);
  });

  it('SUBSCRIBER нет — ok без изменений: version и updatedAt те же', () => {
    const ar = restore('MENTOR');
    expectOk(ar.leaveCommunity('school', T1));
    expect(ar.snapshot()).toEqual(stored({ roles: ['MENTOR'] }));
  });

  it('вход, выход, вход — роль одна, version растёт на каждую смену', () => {
    const ar = restore('GUEST');
    expectOk(ar.joinCommunity('school', T1));
    expectOk(ar.leaveCommunity('school', T1));
    expectOk(ar.joinCommunity('school', T1));
    expect(ar.snapshot().roles).toEqual(['GUEST', 'SUBSCRIBER']);
    expect(ar.snapshot().version).toBe(3);
  });
});
