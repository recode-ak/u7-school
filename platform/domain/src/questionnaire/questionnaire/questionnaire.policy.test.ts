import { describe, expect, it } from 'bun:test';
import type { UserView } from '@u7-scl/domain/user/contract';
import { userSubject } from '@u7-scl/domain/user/testing';
import { QuestionnaireAr } from './questionnaire.ar';
import {
  ADMIN_USER,
  OTHER_USER,
  RESPONDENT,
  stored,
} from './questionnaire.fixture';
import { QuestionnairePolicy } from './questionnaire.policy';

// Правила смотрят на респондента анкеты и на `isAdmin()` субъекта; остальные
// роли они не различают — отказ проверен одной строкой.

const who = (uuid: string, ...roles: UserView['roles']) =>
  userSubject({ uuid, roles });
const questionnaire = QuestionnaireAr.restore(stored('in_progress'));
const ctx = { questionnaire };
const { hasRespondent, isRespondent, isAdmin, canAccess, canListFor } =
  QuestionnairePolicy.rules;

describe('QuestionnairePolicy.hasRespondent', () => {
  it('человек — allowed, системный вызов без человека — denied правилом hasRespondent', () => {
    expect(hasRespondent.evaluate(who(RESPONDENT, 'GUEST'), {}).allowed).toBe(
      true,
    );
    expect(hasRespondent.evaluate(undefined, {})).toMatchObject({
      allowed: false,
      rule: 'hasRespondent',
    });
  });
});

describe('QuestionnairePolicy.isRespondent', () => {
  it('респондент анкеты — allowed, роли не важны', () => {
    expect(isRespondent.evaluate(who(RESPONDENT, 'GUEST'), ctx).allowed).toBe(
      true,
    );
  });

  it('другой пользователь — denied', () => {
    expect(isRespondent.evaluate(who(OTHER_USER, 'GUEST'), ctx)).toMatchObject({
      allowed: false,
      rule: 'isRespondent',
    });
  });

  it('admin, не респондент — denied', () => {
    expect(isRespondent.evaluate(who(ADMIN_USER, 'ADMIN'), ctx)).toMatchObject({
      allowed: false,
      rule: 'isRespondent',
    });
  });
});

describe('QuestionnairePolicy.isAdmin', () => {
  it('роль admin — allowed', () => {
    expect(isAdmin.evaluate(who(ADMIN_USER, 'ADMIN'), {}).allowed).toBe(true);
  });

  it('не админ (ментор) — denied', () => {
    expect(isAdmin.evaluate(who(OTHER_USER, 'MENTOR'), {})).toMatchObject({
      allowed: false,
      rule: 'isAdmin',
    });
  });
});

describe('QuestionnairePolicy.canAccess', () => {
  it('респондент — allowed', () => {
    expect(canAccess.evaluate(who(RESPONDENT, 'GUEST'), ctx).allowed).toBe(
      true,
    );
  });

  it('admin читает и правит чужую анкету — allowed', () => {
    expect(canAccess.evaluate(who(ADMIN_USER, 'ADMIN'), ctx).allowed).toBe(
      true,
    );
  });

  it('чужой не-админ — denied', () => {
    expect(canAccess.evaluate(who(OTHER_USER, 'GUEST'), ctx)).toMatchObject({
      allowed: false,
      rule: 'canAccess',
    });
  });
});

describe('QuestionnairePolicy.canListFor', () => {
  it('свой список — allowed', () => {
    expect(
      canListFor.evaluate(who(RESPONDENT, 'GUEST'), { userId: RESPONDENT })
        .allowed,
    ).toBe(true);
  });

  it('admin — чужой список allowed', () => {
    expect(
      canListFor.evaluate(who(ADMIN_USER, 'ADMIN'), { userId: RESPONDENT })
        .allowed,
    ).toBe(true);
  });

  it('чужой список — denied', () => {
    const decision = canListFor.evaluate(who(OTHER_USER, 'GUEST'), {
      userId: RESPONDENT,
    });
    expect(decision).toMatchObject({ allowed: false, rule: 'canListFor' });
  });
});
