import { beforeEach, describe, expect, it } from 'bun:test';
import type { GroupParticipantState } from '@u7-scl/domain/stream';
import {
  type GroupMemberTarget,
  STUDENT_GROUP_KEY,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import {
  approvedBy,
  DECLINED,
  EXCLUDED,
  LISTED,
  makeEnv,
  mentor,
  PARTICIPANT,
  PENDING,
  participantState,
  REQ,
  system,
  USER,
} from '../group-participant-uc.fixture';
import { ListJoinApprovalsUc } from './list-join-approvals.uc';
import { ListJoinDeclinesUc } from './list-join-declines.uc';
import { ListOutsiderExclusionsUc } from './list-outsider-exclusions.uc';

// Query реакций сообщества (`approve`, `decline`, `exclude`; В4, В11): вызываются
// без субъекта по событию участника, поэтому цель берут из текущего состояния
// участника, а не из входа (`messenger-package.md` §6), и каждый проверяет свой
// статус: повтор устаревшего события не одобряет, не отклоняет и не исключает
// того, у кого решение уже другое. Три UC одной формы — один файл (TST-08).

let env: ReturnType<typeof makeEnv>;

const person: GroupMemberTarget[] = [
  { community: STUDENT_GROUP_KEY, person: USER },
];

/** Строка таблицы: query, состояния участника с целью и без неё. */
type Reaction = {
  readonly name: string;
  readonly make: () =>
    | ListJoinApprovalsUc
    | ListJoinDeclinesUc
    | ListOutsiderExclusionsUc;
  readonly hit: readonly (readonly [string, Partial<GroupParticipantState>])[];
  readonly miss: readonly (readonly [string, Partial<GroupParticipantState>])[];
};

/** Три query: класс, состояния участника, при которых цель есть, и при которых нет. */
const REACTIONS: readonly Reaction[] = [
  {
    name: 'listJoinApprovals — одобренная заявка',
    make: () => new ListJoinApprovalsUc(env.deps, StreamModuleDef),
    hit: [
      ['одобрена организатором', { request: approvedBy('organizer') }],
      ['одобрена по основанию', { request: approvedBy('basis') }],
    ],
    miss: [
      ['заявка ждёт решения', { request: PENDING }],
      ['заявка отклонена', { request: DECLINED }],
      ['заявки нет', {}],
    ],
  },
  {
    name: 'listJoinDeclines — отклонённая заявка',
    make: () => new ListJoinDeclinesUc(env.deps, StreamModuleDef),
    hit: [['заявка отклонена', { request: DECLINED }]],
    miss: [
      ['заявка ждёт решения', { request: PENDING }],
      ['заявка одобрена', { request: approvedBy('organizer') }],
      ['заявки нет', {}],
    ],
  },
  {
    name: 'listOutsiderExclusions — исключённый посторонний',
    make: () => new ListOutsiderExclusionsUc(env.deps, StreamModuleDef),
    hit: [['исключён', { outsider: EXCLUDED }]],
    miss: [
      ['в списке, не исключён (вошёл снова)', { outsider: LISTED }],
      ['входа в обход нет', {}],
    ],
  },
];

beforeEach(() => {
  env = makeEnv();
});

for (const { name, make, hit, miss } of REACTIONS) {
  describe(name, () => {
    const ask = (
      caller: typeof system | typeof mentor = system,
      participantId = PARTICIPANT,
    ) => make().handle({ participantId }, caller, REQ);

    it.each(hit)(
      '%s — цель: сообщество и человек из состояния участника',
      async (_, extra) => {
        env.participants.seed(participantState(extra));

        expect(expectOk(await ask())).toEqual(person);
        expect(env.participants.saved).toEqual([]);
      },
    );

    it.each(miss)('%s — пусто', async (_, extra) => {
      env.participants.seed(participantState(extra));

      expect(expectOk(await ask())).toEqual([]);
    });

    it('участника нет — пусто, не ошибка', async () => {
      expect(expectOk(await ask())).toEqual([]);
    });

    it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
      const res = await ask(mentor);

      expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
        callerKind: 'user',
      });
    });
  });
}
