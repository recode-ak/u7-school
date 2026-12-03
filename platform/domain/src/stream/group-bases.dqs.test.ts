import { describe, expect, it } from 'bun:test';
import type { SchoolRole } from '@u7-scl/domain/user/contract';
import { GroupBasesDqs } from './group-bases.dqs';
import { StudentAr } from './student/student.ar';
import { STREAM, stored } from './student/student.fixture';
import type { StudentState } from './student/student.state';
import type { GroupBasisFacts } from './student-group.types';

// Основания членства в группе студентов школы (Р-10, П-8): факты — записи
// пользователя, роли школы, потоки, тему которых удалил бот, и решение
// организатора о принятой заявке. Порядок оснований фиксирован: studying,
// wants_to_continue, graduate, school_role, organizer_decision.

const OTHER_STREAM = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const UUIDS = [
  'a1111111-1111-4111-8111-111111111111',
  'a2222222-2222-4222-8222-222222222222',
  'a3333333-3333-4333-8333-333333333333',
];

type Choice = 'wants_next' | 'wants_repeat' | 'undecided';

/** Запись; `choice` — выбор «что дальше» у завершённой, `index` — отдельный uuid. */
const record = (
  status: StudentState['status'],
  extra: { choice?: Choice; streamId?: string; index?: number } = {},
) =>
  StudentAr.restore(
    stored(status, {
      uuid: UUIDS[extra.index ?? 0] as string,
      streamId: extra.streamId ?? STREAM,
      ...(extra.choice === undefined
        ? {}
        : { completionDetails: { nextPreference: extra.choice } }),
    }),
  );

const facts = (
  schoolRoles: readonly SchoolRole[] = [],
  removed: readonly string[] = [],
  admittedByOrganizer = false,
): GroupBasisFacts => ({
  schoolRoles,
  removedTopicStreamIds: new Set(removed),
  admittedByOrganizer,
});

describe('GroupBasesDqs', () => {
  it.each(['enrolled', 'active'] as const)(
    '%s — основание studying',
    (status) => {
      const dqs = new GroupBasesDqs([record(status)], facts());

      expect(dqs.bases()).toEqual(['studying']);
      expect(dqs.hasBasis()).toBe(true);
    },
  );

  it.each([
    ['advanced', 'wants_next'],
    ['advanced', 'wants_repeat'],
    ['not_advanced', 'wants_repeat'],
  ] as const)(
    '%s с выбором %s — wants_to_continue, даже когда тему потока удалили',
    (status, choice) => {
      const dqs = new GroupBasesDqs(
        [record(status, { choice })],
        facts([], [STREAM]),
      );

      expect(dqs.bases()).toEqual(['wants_to_continue']);
      expect(dqs.hasBasis()).toBe(true);
    },
  );

  it.each([
    ['advanced', 'undecided'],
    ['not_advanced', 'undecided'],
    ['advanced', undefined],
  ] as const)(
    '%s без выбора (%s) — только graduate, пока тема потока не удалена',
    (status, choice) => {
      const dqs = new GroupBasesDqs(
        [record(status, choice === undefined ? {} : { choice })],
        facts(),
      );

      expect(dqs.bases()).toEqual(['graduate']);
    },
  );

  it('выпускник без выбора теряет основание, когда бот удалил тему его потока', () => {
    const dqs = new GroupBasesDqs(
      [record('advanced', { choice: 'undecided' })],
      facts([], [STREAM]),
    );

    expect(dqs.bases()).toEqual([]);
    expect(dqs.hasBasis()).toBe(false);
  });

  it('удалена тема другого потока — graduate остаётся', () => {
    const dqs = new GroupBasesDqs(
      [record('advanced', { choice: 'undecided' })],
      facts([], [OTHER_STREAM]),
    );

    expect(dqs.bases()).toEqual(['graduate']);
  });

  it.each([[['MENTOR']], [['ORGANIZER']], [['MENTOR', 'ORGANIZER']]] as const)(
    'роли школы %s — school_role без записей',
    (roles) => {
      const dqs = new GroupBasesDqs([], facts(roles));

      expect(dqs.bases()).toEqual(['school_role']);
      expect(dqs.hasBasis()).toBe(true);
    },
  );

  it('ушедший оснований не даёт', () => {
    const dqs = new GroupBasesDqs([record('abandoned')], facts());

    expect(dqs.bases()).toEqual([]);
    expect(dqs.hasBasis()).toBe(false);
  });

  it('заявку участника принял организатор — основание organizer_decision, без записей и ролей', () => {
    const dqs = new GroupBasesDqs([], facts([], [], true));

    expect(dqs.bases()).toEqual(['organizer_decision']);
    expect(dqs.hasBasis()).toBe(true);
  });

  it('решение организатора — основание само по себе: у ушедшего с потока остаётся', () => {
    const dqs = new GroupBasesDqs([record('abandoned')], facts([], [], true));

    expect(dqs.bases()).toEqual(['organizer_decision']);
  });

  it('записей и ролей нет — оснований нет', () => {
    const dqs = new GroupBasesDqs([], facts());

    expect(dqs.bases()).toEqual([]);
    expect(dqs.hasBasis()).toBe(false);
  });

  it('все основания вместе — в фиксированном порядке, не зависящем от порядка записей', () => {
    const records = [
      record('advanced', { choice: 'undecided', index: 2 }),
      record('advanced', {
        choice: 'wants_next',
        streamId: OTHER_STREAM,
        index: 1,
      }),
      record('active', { index: 0 }),
    ];

    const dqs = new GroupBasesDqs(records, facts(['MENTOR'], [], true));

    expect(dqs.bases()).toEqual([
      'studying',
      'wants_to_continue',
      'graduate',
      'school_role',
      'organizer_decision',
    ]);
  });
});
