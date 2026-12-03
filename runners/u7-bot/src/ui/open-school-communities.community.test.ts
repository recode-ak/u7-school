import { describe, expect, test } from 'bun:test';
import {
  AcceptGroupJoinUcDef,
  ListGroupExclusionsUcDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { OPEN_SCHOOL_COMMUNITY } from './open-school-bot.community';
import { OPEN_SCHOOL_COMMUNITIES } from './open-school-communities.community';
import { OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY } from './open-school-student-group.community';

// Манифест группы студентов и общий манифест графа: у приложения один объект
// `ChatAppSpec.community` (D-UI-60), исполнителей в оболочке два — школьный и
// группы студентов (D-UI-59); объединение = школа + студенты, объекты те же.

describe('манифест группы студентов', () => {
  test('сигналы: вступление (посторонний — чужой, strangers) и уход, вход — человек из сигнала', () => {
    const [joined, left] = OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.signals ?? [];

    expect(joined).toMatchObject({
      name: 'studentJoined',
      signal: 'joined',
      uc: AcceptGroupJoinUcDef,
      input: { userId: 'person' },
      strangers: true,
    });
    expect(left).toMatchObject({
      name: 'studentLeft',
      signal: 'left',
      input: { userId: 'person' },
    });
    expect(left?.strangers).toBeUndefined();
    expect(OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.signals).toHaveLength(2);
  });

  test('реакций две: studentExclusion (уход) и studentPreferenceExclusion (смена выбора «что дальше»)', () => {
    expect(OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions).toHaveLength(2);
    expect(
      OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions?.map((one) => one.name),
    ).toEqual(['studentExclusion', 'studentPreferenceExclusion']);
  });

  test('реакция studentExclusion: student.abandoned → список исключаемых → exclude группы студентов', () => {
    expect(OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions?.[0]).toMatchObject({
      name: 'studentExclusion',
      event: StudentEvents.abandoned,
      input: { studentId: 'studentId' },
      operation: 'exclude',
      targets: { community: 'community', person: 'person' },
    });
  });

  test('реакция studentPreferenceExclusion: student.nextPreferenceChosen → тот же UC и вход → тот же exclude и цели', () => {
    expect(OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions?.[1]).toMatchObject({
      name: 'studentPreferenceExclusion',
      event: StudentEvents.nextPreferenceChosen,
      uc: ListGroupExclusionsUcDef,
      input: { studentId: 'studentId' },
      operation: 'exclude',
      targets: { community: 'community', person: 'person' },
    });
  });
});

describe('OPEN_SCHOOL_COMMUNITIES: объединение для графа', () => {
  const school = OPEN_SCHOOL_COMMUNITY.signals ?? [];
  const students = OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.signals ?? [];

  test('сигналы = сигналы школы + сигналы группы студентов, в этом порядке, те же объекты', () => {
    const merged = OPEN_SCHOOL_COMMUNITIES.signals ?? [];

    expect(merged).toHaveLength(school.length + students.length);
    [...school, ...students].forEach((one, index) => {
      expect(merged[index]).toBe(one);
    });
  });

  test('реакции = реакции группы студентов, у школы реакций нет', () => {
    expect(OPEN_SCHOOL_COMMUNITY.reactions ?? []).toEqual([]);
    expect(OPEN_SCHOOL_COMMUNITIES.reactions).toEqual(
      OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions ?? [],
    );
    (OPEN_SCHOOL_COMMUNITIES.reactions ?? []).forEach((one, index) => {
      expect(one).toBe(
        (OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions ?? [])[index] as never,
      );
    });
  });

  test('имена сигналов и реакций в объединении уникальны', () => {
    const names = [
      ...(OPEN_SCHOOL_COMMUNITIES.signals ?? []),
      ...(OPEN_SCHOOL_COMMUNITIES.reactions ?? []),
    ].map((one) => one.name);

    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual([
      'joined',
      'botAdded',
      'left',
      'studentJoined',
      'studentLeft',
      'studentExclusion',
      'studentPreferenceExclusion',
    ]);
  });
});
