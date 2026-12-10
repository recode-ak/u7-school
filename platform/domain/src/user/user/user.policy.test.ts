import { describe, expect, it } from 'bun:test';
import { allowed } from 'dmg-core';
import { UserAr } from './user.ar';
import { stored } from './user.fixture';
import { UserPolicy } from './user.policy';
import type { UserRole } from './user.state';

// Перенос `policy.test.ts` (TST-08): canAddRole/canRemoveRole → canManageRoles,
// canCreate → canRegisterGuest по тому же правилу «только ADMIN». Ветки
// canCreate (С2) и isAuthor (Т4) не переносятся.

const who = (...roles: UserRole[]) => UserAr.restore(stored({ roles }));

const { canManageRoles, canRegisterGuest } = UserPolicy.rules;

describe('UserPolicy.canManageRoles', () => {
  it('админ — allowed', () => {
    expect(canManageRoles.evaluate(who('ADMIN'), {})).toEqual(allowed);
  });

  it('админ среди других ролей — allowed', () => {
    expect(canManageRoles.evaluate(who('MENTOR', 'ADMIN'), {})).toEqual(
      allowed,
    );
  });

  it('не админ — denied правилом canManageRoles', () => {
    expect(canManageRoles.evaluate(who('MENTOR'), {})).toMatchObject({
      allowed: false,
      rule: 'canManageRoles',
    });
  });
});

describe('UserPolicy.canRegisterGuest', () => {
  it('админ — allowed', () => {
    expect(canRegisterGuest.evaluate(who('ADMIN'), {})).toEqual(allowed);
  });

  it('не админ — denied правилом canRegisterGuest', () => {
    expect(canRegisterGuest.evaluate(who('MENTOR'), {})).toMatchObject({
      allowed: false,
      rule: 'canRegisterGuest',
    });
  });
});
