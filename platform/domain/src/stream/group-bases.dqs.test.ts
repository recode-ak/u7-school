import { describe, expect, it } from 'bun:test';
import type { SchoolRole } from '@u7-scl/domain/user/contract';
import { expectOk } from 'dmg-core/testing';
import { GroupBasesDqs } from './group-bases.dqs';
import { StudentAr } from './student/student.ar';
import { MODULE, STEP_1, STREAM, stored, T0 } from './student/student.fixture';
import type { StudentState } from './student/student.state';
import type { GroupBasisFacts } from './student-group.types';

// Основания членства в группе студентов школы: факты — записи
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
type Decision = 'kept' | 'removed';

/**
 * Запись; `choice` — выбор «что дальше» у завершённой, `index` — отдельный
 * uuid, `decision` — решение организатора при пересмотре выпускников.
 */
const record = (
  status: StudentState['status'],
  extra: {
    choice?: Choice;
    streamId?: string;
    index?: number;
    decision?: Decision;
  } = {},
) =>
  StudentAr.restore(
    stored(status, {
      uuid: UUIDS[extra.index ?? 0] as string,
      streamId: extra.streamId ?? STREAM,
      ...(extra.choice === undefined
        ? {}
        : { completionDetails: { nextPreference: extra.choice } }),
      ...(extra.decision === undefined
        ? {}
        : { alumniReview: { decision: extra.decision, at: T0 + 1 } }),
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

  it.each(['requested', 'declined'] as const)(
    'заявка в потоке (%s) — оснований в группе нет',
    (status) => {
      const dqs = new GroupBasesDqs([record(status)], facts());

      expect(dqs.bases()).toEqual([]);
      expect(dqs.hasBasis()).toBe(false);
    },
  );

  it('заявка рядом со старым исходом: основание даёт только выпускник, заявка не добавляет studying', () => {
    const dqs = new GroupBasesDqs(
      [
        record('advanced', { choice: 'undecided' }),
        record('requested', { index: 1, streamId: OTHER_STREAM }),
      ],
      facts(),
    );

    expect(dqs.bases()).toEqual(['graduate']);
  });

  it('после одобрения заявка (active) даёт основание studying', () => {
    const approved = record('requested', { index: 1 });
    expect(new GroupBasesDqs([approved], facts()).bases()).toEqual([]);
    expectOk(approved.approve(STEP_1, MODULE, T0 + 1));
    expect(new GroupBasesDqs([approved], facts()).bases()).toEqual([
      'studying',
    ]);
  });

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

  // Пересмотр выпускников: решение организатора лежит на записи и
  // снимает оба основания, которые держит выпуск, — `graduate` и `wants_to_continue`.
  it.each([
    ['advanced', 'undecided'],
    ['advanced', 'wants_next'],
    ['not_advanced', 'wants_repeat'],
  ] as const)(
    'убранный организатором выпускник (%s, выбор %s) — оснований нет',
    (status, choice) => {
      const dqs = new GroupBasesDqs(
        [record(status, { choice, decision: 'removed' })],
        facts(),
      );

      expect(dqs.bases()).toEqual([]);
      expect(dqs.hasBasis()).toBe(false);
    },
  );

  it.each([
    ['undecided', ['graduate']],
    ['wants_next', ['wants_to_continue', 'graduate']],
  ] as const)(
    'решение «оставить» (выбор %s) основания не меняет',
    (choice, expected) => {
      const dqs = new GroupBasesDqs(
        [record('advanced', { choice, decision: 'kept' })],
        facts(),
      );

      expect(dqs.bases()).toEqual([...expected]);
    },
  );

  it('решение «убрать» — на записи: другая запись-выпускник человека основание держит', () => {
    const dqs = new GroupBasesDqs(
      [
        record('advanced', { choice: 'undecided', decision: 'removed' }),
        record('advanced', {
          choice: 'wants_next',
          streamId: OTHER_STREAM,
          index: 1,
        }),
      ],
      facts(),
    );

    expect(dqs.bases()).toEqual(['wants_to_continue', 'graduate']);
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
