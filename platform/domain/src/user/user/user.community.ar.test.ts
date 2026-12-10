import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import { UserAr } from './user.ar';
import { stored, T1 } from './user.fixture';
import type { UserRole } from './user.state';

// Сообщество: ключ → роль решает домен; добавление и снятие роли
// наследуют идемпотентность `addRole`/`removeRole` (см. user.ar.test.ts).

const restore = (...roles: UserRole[]) => UserAr.restore(stored({ roles }));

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
});
