import type { UserAr } from '@u7-scl/domain/user/contract';
import { PolicyDef, type ReadonlyAr, Rule } from 'dmg-core';

/** Субъект прав по группе студентов: вопросы ролей — у `UserAr` (D-69). */
type GroupParticipantSubject = Pick<
  ReadonlyAr<UserAr>,
  'uuid' | 'isSchoolOrganizer' | 'isAdmin'
>;

const isSchoolOrganizer = Rule.of({
  name: 'isSchoolOrganizer',
  label: 'Организатор школы',
  denyMessage: 'Решать по группе студентов может организатор школы',
  check: (subject: GroupParticipantSubject) => subject.isSchoolOrganizer(),
});

const isAdmin = Rule.of({
  name: 'isAdmin',
  label: 'Администратор',
  denyMessage: 'Решать по группе студентов может организатор школы',
  check: (subject: GroupParticipantSubject) => subject.isAdmin(),
});

/**
 * Права по заявкам и посторонним в группе студентов школы (В5, П-2):
 * организатор школы по списку сборки или администратор. Роль `ORGANIZER` в
 * записи без списка школы права не даёт.
 */
export const GroupParticipantPolicy = PolicyDef.define({
  name: 'groupParticipant',
  label: 'Права по группе студентов школы',
  description:
    'Кто решает по заявкам и посторонним в группе студентов: организатор школы или администратор.',
  rules: {
    canDecide: Rule.anyOf(
      {
        name: 'canDecide',
        label: 'Организатор школы или администратор',
        denyMessage: 'Решать по группе студентов может организатор школы',
      },
      isSchoolOrganizer,
      isAdmin,
    ),
  },
});
