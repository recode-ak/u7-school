import { beforeEach, describe, expect, it } from 'bun:test';
import {
  GroupParticipantAr,
  StudentAr,
  type StudentState,
} from '@u7-scl/domain/stream';
import {
  OTHER_STREAM,
  streamOf,
  studentState,
} from '../student/uc/student-uc.fixture';
import { GroupFactsCollector } from './group-facts.collector';
import {
  approvedBy,
  EXCLUDED,
  LISTED,
  makeEnv,
  OTHER_PARTICIPANT,
  OTHER_USER,
  PARTICIPANT,
  participantState,
  STREAM,
  T0,
  THIRD_PARTICIPANT,
  THIRD_USER,
  USER,
  withSchool,
} from './group-participant-uc.fixture';

// Сборщик фактов человека группы студентов: единственное место, где
// прикладной слой собирает роли школы, потоки с удалённой темой и решение
// организатора. Шесть UC берут факты у него (`group-facts.wiring.test.ts`),
// поэтому все ветки сборки — здесь. Основания по фактам решает `GroupBasesDqs`.

const HANDLE = '-1001234567890:42';
const FOURTH_USER = '13131313-1313-4313-8313-131313131313';
/** Потоки: тема удалена (`STREAM`), жива (`OTHER_STREAM`), темы не было, потока нет в базе. */
const REMOVED = STREAM;
const LIVE = OTHER_STREAM;
const NO_TOPIC = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const MISSING = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
/** Поток с удалённой темой, в котором человек не выпускник, а идущий студент. */
const REMOVED_WALKING = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

const recordId = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** Выпускник потока без выбора «что дальше»: запись `n` пользователя `userId`. */
const graduate = (n: number, streamId: string, userId = USER): StudentState =>
  studentState('advanced', {
    uuid: recordId(n),
    streamId,
    userId,
    completionDetails: { nextPreference: 'undecided' },
  });

const restored = (...states: StudentState[]) =>
  states.map((state) => StudentAr.restore(state));

let env: ReturnType<typeof makeEnv>;

const collector = (school: Parameters<typeof withSchool>[1] = {}) =>
  new GroupFactsCollector(withSchool(env, school));

/** Все потоки сценария: у каждого своя судьба темы. */
beforeEach(() => {
  env = makeEnv();
  env.seedStudents();
  env.seedStreams(
    streamOf('completed', { uuid: REMOVED, topicRemovedAt: T0 }),
    streamOf('completed', {
      uuid: LIVE,
      topic: { handle: HANDLE, removeAt: T0 },
    }),
    streamOf('completed', { uuid: NO_TOPIC }),
    streamOf('active', { uuid: REMOVED_WALKING, topicRemovedAt: T0 }),
  );
});

describe('GroupFactsCollector.person', () => {
  it('роли школы спрашиваются у порта по userId человека', async () => {
    const asked: string[] = [];

    const facts = await collector({
      rolesOf: (userId) => {
        asked.push(userId);
        return ['MENTOR'];
      },
    }).person(USER, []);

    expect(asked).toEqual([USER]);
    expect(facts.schoolRoles).toEqual(['MENTOR']);
  });

  it('удалённая тема — только у потоков выпускника: живая, не бывшая, отсутствующая и поток идущего студента не в счёте', async () => {
    const records = restored(
      graduate(1, REMOVED),
      graduate(2, LIVE),
      graduate(3, NO_TOPIC),
      graduate(4, MISSING),
      studentState('active', { uuid: recordId(5), streamId: REMOVED_WALKING }),
    );

    const facts = await collector().person(USER, records);

    expect(facts.removedTopicStreamIds).toEqual(new Set([REMOVED]));
  });

  it('потоки спрашиваются у репозитория разом и без повторов: выпускники одного потока — один id, идущие студенты не спрашиваются', async () => {
    const asked: string[][] = [];
    const original = env.streams.findByIds.bind(env.streams);
    env.streams.findByIds = async (ids) => {
      asked.push([...ids]);
      return original(ids);
    };
    const records = restored(
      graduate(1, REMOVED),
      graduate(2, REMOVED),
      graduate(3, LIVE),
      studentState('active', { uuid: recordId(4), streamId: REMOVED_WALKING }),
    );

    await collector().person(USER, records);

    expect(asked).toHaveLength(1);
    expect([...(asked[0] ?? [])].sort()).toEqual([REMOVED, LIVE].sort());
  });
});

describe('GroupFactsCollector.basis', () => {
  it.each([
    ['записи участника нет', undefined, false],
    ['заявку принял организатор', { request: approvedBy('organizer') }, true],
    [
      'заявка одобрена по основанию, а не организатором',
      { request: approvedBy('basis') },
      false,
    ],
  ] as const)('admittedByOrganizer: %s → %s', async (_, extra, expected) => {
    const participant =
      extra === undefined
        ? undefined
        : GroupParticipantAr.restore(participantState(extra));

    const facts = await collector().basis(USER, [], participant);

    expect(facts.admittedByOrganizer).toBe(expected);
  });

  it('факты человека входят целиком: роли и удалённые темы — рядом с решением организатора', async () => {
    const facts = await collector({ rolesOf: () => ['MENTOR'] }).basis(
      USER,
      restored(graduate(1, REMOVED)),
      GroupParticipantAr.restore(
        participantState({ request: approvedBy('organizer') }),
      ),
    );

    expect(facts).toEqual({
      schoolRoles: ['MENTOR'],
      removedTopicStreamIds: new Set([REMOVED]),
      admittedByOrganizer: true,
    });
  });
});

describe('GroupFactsCollector.leaverCandidates', () => {
  beforeEach(() => {
    env.seedStudents(
      graduate(1, REMOVED),
      graduate(2, LIVE),
      graduate(3, REMOVED, OTHER_USER),
      studentState('active', {
        uuid: recordId(4),
        streamId: REMOVED,
        userId: THIRD_USER,
      }),
      studentState('abandoned', {
        uuid: recordId(5),
        streamId: REMOVED,
        userId: FOURTH_USER,
      }),
    );
    env.participants.seed(
      participantState({
        uuid: OTHER_PARTICIPANT,
        userId: OTHER_USER,
        request: approvedBy('organizer'),
      }),
    );
  });

  it('кандидаты — только выпускники этого потока: идущие, ушедшие и чужие выпускники не попадают', async () => {
    const candidates = await collector().leaverCandidates(REMOVED);

    expect(candidates.map((one) => one.userId).sort()).toEqual(
      [USER, OTHER_USER].sort(),
    );
  });

  it('у кандидата все записи его человека (и других потоков) и факты: роли, удалённые темы, решение организатора', async () => {
    const candidates = await collector({
      rolesOf: (userId) => (userId === OTHER_USER ? ['MENTOR'] : []),
    }).leaverCandidates(REMOVED);

    const mine = candidates.find((one) => one.userId === USER);
    const other = candidates.find((one) => one.userId === OTHER_USER);
    expect(mine?.records.map((record) => record.uuid).sort()).toEqual(
      [recordId(1), recordId(2)].sort(),
    );
    expect(mine?.facts).toEqual({
      schoolRoles: [],
      removedTopicStreamIds: new Set([REMOVED]),
      admittedByOrganizer: false,
    });
    expect(other?.records.map((record) => record.uuid)).toEqual([recordId(3)]);
    expect(other?.facts).toEqual({
      schoolRoles: ['MENTOR'],
      removedTopicStreamIds: new Set([REMOVED]),
      admittedByOrganizer: true,
    });
  });
});

describe('GroupFactsCollector.alumniCandidates', () => {
  beforeEach(() => {
    env.seedStudents(
      graduate(1, REMOVED),
      graduate(2, LIVE),
      graduate(3, REMOVED, OTHER_USER),
      studentState('active', {
        uuid: recordId(4),
        streamId: LIVE,
        userId: THIRD_USER,
      }),
      studentState('abandoned', {
        uuid: recordId(5),
        streamId: REMOVED,
        userId: FOURTH_USER,
      }),
      // У выпускника есть и идущая запись: человек — кандидат, запись — среди его записей
      studentState('active', {
        uuid: recordId(6),
        streamId: NO_TOPIC,
        userId: OTHER_USER,
      }),
    );
    env.participants.seed(
      participantState({
        uuid: OTHER_PARTICIPANT,
        userId: OTHER_USER,
        request: approvedBy('organizer'),
      }),
    );
  });

  it('кандидаты — выпускники всех потоков, по одному на человека: идущие и ушедшие без выпуска не попадают', async () => {
    const candidates = await collector().alumniCandidates();

    expect(candidates.map((one) => one.userId).sort()).toEqual(
      [USER, OTHER_USER].sort(),
    );
  });

  it('у кандидата все записи его человека (и живая тоже) и факты: роли, удалённые темы, решение организатора', async () => {
    const candidates = await collector({
      rolesOf: (userId) => (userId === OTHER_USER ? ['MENTOR'] : []),
    }).alumniCandidates();

    const mine = candidates.find((one) => one.userId === USER);
    const other = candidates.find((one) => one.userId === OTHER_USER);
    expect(mine?.records.map((record) => record.uuid).sort()).toEqual(
      [recordId(1), recordId(2)].sort(),
    );
    expect(mine?.facts).toEqual({
      schoolRoles: [],
      removedTopicStreamIds: new Set([REMOVED]),
      admittedByOrganizer: false,
    });
    expect(other?.records.map((record) => record.uuid).sort()).toEqual(
      [recordId(3), recordId(6)].sort(),
    );
    expect(other?.facts).toEqual({
      schoolRoles: ['MENTOR'],
      removedTopicStreamIds: new Set([REMOVED]),
      admittedByOrganizer: true,
    });
  });
});

describe('GroupFactsCollector.outsiderCandidates', () => {
  beforeEach(() => {
    env.participants.seed(
      participantState({ uuid: PARTICIPANT, userId: USER, outsider: LISTED }),
      participantState({
        uuid: OTHER_PARTICIPANT,
        userId: OTHER_USER,
        outsider: EXCLUDED,
      }),
      // Без входа в обход — не кандидат
      participantState({
        uuid: THIRD_PARTICIPANT,
        userId: THIRD_USER,
        request: approvedBy('basis'),
      }),
    );
    env.seedStudents(
      studentState('active', {
        uuid: recordId(1),
        streamId: LIVE,
        userId: USER,
      }),
      studentState('active', {
        uuid: recordId(2),
        streamId: NO_TOPIC,
        userId: USER,
      }),
    );
  });

  it('по кандидату на каждую запись с входом в обход, в том числе исключённую', async () => {
    const candidates = await collector().outsiderCandidates();

    expect(candidates.map((one) => one.participant.uuid).sort()).toEqual(
      [PARTICIPANT, OTHER_PARTICIPANT].sort(),
    );
  });

  it('у каждого свои записи студента и свои факты: роли школы', async () => {
    const candidates = await collector({
      rolesOf: (userId) => (userId === OTHER_USER ? ['MENTOR'] : []),
    }).outsiderCandidates();

    const mine = candidates.find((one) => one.participant.uuid === PARTICIPANT);
    const other = candidates.find(
      (one) => one.participant.uuid === OTHER_PARTICIPANT,
    );
    expect(mine?.records.map((record) => record.uuid).sort()).toEqual(
      [recordId(1), recordId(2)].sort(),
    );
    expect(mine?.facts.schoolRoles).toEqual([]);
    expect(other?.records).toEqual([]);
    expect(other?.facts.schoolRoles).toEqual(['MENTOR']);
  });
});
