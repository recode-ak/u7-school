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
import { OTHER_USER, stored, USER } from './student.fixture';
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
  canReadActive,
  canDecideRequest,
} = StudentPolicy.rules;

describe('StudentPolicy.isSelf', () => {
  it.each(['SUBSCRIBER', 'GUEST'] as const)(
    'владелец записи с ролью %s — allowed (роли не важны)',
    (role) => {
      expect(isSelf.evaluate(who(USER, role), { student })).toEqual(allowed);
    },
  );

  it.each([
    ['другой студент', who(OTHER_USER, 'GUEST')],
    ['ментор потока', who(MENTOR, 'GUEST')],
    ['админ', who(OTHER_USER, 'ADMIN')],
  ])('%s — denied', (_, subject) => {
    expect(isSelf.evaluate(subject, { student }).allowed).toBe(false);
  });

  it('без субъекта (гость) — denied', () => {
    expect(isSelf.evaluate(undefined, { student }).allowed).toBe(false);
  });

  it('отказ называет шаг, занятие и выход: правило читают completeStep, UC занятия и dropStudent', () => {
    expect(
      isSelf.evaluate(who(OTHER_USER, 'GUEST'), { student }),
    ).toMatchObject({
      allowed: false,
      denyMessage:
        'Отметить шаг, вести занятие или выйти из потока может только сам студент',
    });
  });
});

describe.each([
  ['canComplete', canComplete],
  ['canMarkAbandoned', canMarkAbandoned],
] as const)('StudentPolicy.%s', (_, rule) => {
  it.each(['enrolled', 'active', 'abandoned', 'advanced'] as const)(
    'ментор потока, студент в статусе %s — allowed',
    (status) => {
      const c = { student: StudentAr.restore(stored(status)), stream };
      expect(rule.evaluate(who(MENTOR, 'GUEST'), c)).toEqual(allowed);
    },
  );

  it('админ, не ментор потока — allowed', () => {
    expect(rule.evaluate(who(OTHER_MENTOR, 'ADMIN'), ctx)).toEqual(allowed);
  });

  it.each([
    ['ментор чужого потока', who(OTHER_MENTOR, 'GUEST')],
    ['сам студент', who(USER, 'GUEST')],
    ['пользователь с ролью GUEST', who(OTHER_USER, 'GUEST')],
  ])('%s — denied', (_, subject) => {
    expect(rule.evaluate(subject, ctx).allowed).toBe(false);
  });

  it('без субъекта (гость-вызывающий) — denied', () => {
    expect(rule.evaluate(undefined, ctx).allowed).toBe(false);
  });
});

describe('StudentPolicy.canReinstate — только ментор потока', () => {
  it.each(['enrolled', 'active', 'abandoned', 'advanced'] as const)(
    'ментор потока, студент в статусе %s — allowed',
    (status) => {
      const c = { student: StudentAr.restore(stored(status)), stream };
      expect(canReinstate.evaluate(who(MENTOR, 'GUEST'), c)).toEqual(allowed);
    },
  );

  it('админ, он же ментор потока — allowed', () => {
    expect(canReinstate.evaluate(who(MENTOR, 'ADMIN'), ctx)).toEqual(allowed);
  });

  it('админ, не ментор потока — denied', () => {
    expect(canReinstate.evaluate(who(OTHER_MENTOR, 'ADMIN'), ctx).allowed).toBe(
      false,
    );
  });

  it.each([
    ['ментор чужого потока', who(OTHER_MENTOR, 'GUEST')],
    ['сам студент', who(USER, 'GUEST')],
    ['пользователь с ролью GUEST', who(OTHER_USER, 'GUEST')],
  ])('%s — denied', (_, subject) => {
    expect(canReinstate.evaluate(subject, ctx).allowed).toBe(false);
  });

  it('без субъекта (гость-вызывающий) — denied', () => {
    expect(canReinstate.evaluate(undefined, ctx).allowed).toBe(false);
  });
});

describe('StudentPolicy.canDecideRequest', () => {
  const requestCtx = () => ({
    student: StudentAr.restore(stored('requested')),
    stream,
  });

  it('ментор потока — allowed', () => {
    expect(
      canDecideRequest.evaluate(who(MENTOR, 'GUEST'), requestCtx()),
    ).toEqual(allowed);
  });

  it('админ, он же ментор потока — allowed', () => {
    expect(
      canDecideRequest.evaluate(who(MENTOR, 'ADMIN'), requestCtx()),
    ).toEqual(allowed);
  });

  it('админ, не ментор потока — denied', () => {
    expect(
      canDecideRequest.evaluate(who(OTHER_MENTOR, 'ADMIN'), requestCtx())
        .allowed,
    ).toBe(false);
  });

  it.each([
    ['ментор другого потока', who(OTHER_MENTOR, 'GUEST')],
    ['сам подавший заявку', who(USER, 'GUEST')],
    ['пользователь с ролью GUEST', who(OTHER_USER, 'GUEST')],
  ])('%s — denied', (_, subject) => {
    expect(canDecideRequest.evaluate(subject, requestCtx()).allowed).toBe(
      false,
    );
  });

  it('без субъекта (гость-вызывающий) — denied', () => {
    expect(canDecideRequest.evaluate(undefined, requestCtx()).allowed).toBe(
      false,
    );
  });

  it('отказ называет решение по заявке', () => {
    expect(
      canDecideRequest.evaluate(who(OTHER_USER, 'GUEST'), requestCtx()),
    ).toMatchObject({
      allowed: false,
      denyMessage: 'Недостаточно прав для решения по заявке',
    });
  });
});

describe('StudentPolicy.canReadActive', () => {
  // Контекст — чью живую запись спрашивают (`getActiveStudent`: «свой или админ»).
  const ofUser = { userId: USER };

  it('человек читает свою запись — allowed (роли не важны)', () => {
    expect(canReadActive.evaluate(who(USER, 'GUEST'), ofUser)).toEqual(allowed);
  });

  it('админ читает чужую запись — allowed', () => {
    expect(canReadActive.evaluate(who(OTHER_USER, 'ADMIN'), ofUser)).toEqual(
      allowed,
    );
  });

  it.each([
    ['другой пользователь', who(OTHER_USER, 'GUEST')],
    ['ментор потока', who(MENTOR, 'GUEST')],
  ])('%s читает чужую запись — denied', (_, subject) => {
    expect(canReadActive.evaluate(subject, ofUser).allowed).toBe(false);
  });

  it('без субъекта (гость) — denied', () => {
    expect(canReadActive.evaluate(undefined, ofUser).allowed).toBe(false);
  });
});
