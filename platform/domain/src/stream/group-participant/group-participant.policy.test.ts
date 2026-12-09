import { describe, expect, it } from 'bun:test';
import type { UserView } from '@u7-scl/domain/user/contract';
import { userSubject } from '@u7-scl/domain/user/testing';
import { allowed } from 'dmg-core';
import { OTHER_USER, USER } from './group-participant.fixture';
import { GroupParticipantPolicy } from './group-participant.policy';

// Кто решает по заявкам и постороннему в группе студентов:
// организатор школы по списку сборки или администратор. Ментор школы, студент
// и гость — нет; роль `ORGANIZER` в записи без списка школы права не даёт
// (как `MENTOR` у `canCreate`). Субъект — `UserAr` через `userSubject`.

const { canDecide } = GroupParticipantPolicy.rules;

const who = (uuid: string, ...roles: UserView['roles']) =>
  userSubject({ uuid, roles });
const inSchool = (
  uuid: string,
  schoolRoles: Array<'MENTOR' | 'ORGANIZER'>,
  ...roles: UserView['roles']
) => userSubject({ uuid, roles }, schoolRoles);

describe('GroupParticipantPolicy.canDecide', () => {
  it('организатор школы по списку — allowed', () => {
    expect(
      canDecide.evaluate(inSchool(USER, ['ORGANIZER'], 'GUEST'), {}),
    ).toEqual(allowed);
  });

  it('администратор — allowed, даже вне списка школы', () => {
    expect(canDecide.evaluate(who(OTHER_USER, 'ADMIN'), {})).toEqual(allowed);
  });

  it('ментор школы — denied', () => {
    expect(
      canDecide.evaluate(inSchool(USER, ['MENTOR'], 'MENTOR'), {}).allowed,
    ).toBe(false);
  });
});
