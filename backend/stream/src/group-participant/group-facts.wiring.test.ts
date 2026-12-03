import { describe, expect, test } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ListGroupExclusionsUc } from '../student/uc/list-group-exclusions.uc';
import {
  OTHER_STREAM,
  owner,
  streamOf,
  studentState,
} from '../student/uc/student-uc.fixture';
import {
  GROUP_INVITE,
  LISTED,
  makeEnv,
  organizer,
  PARTICIPANT,
  participantState,
  REQ,
  STREAM,
  system,
  T0,
  USER,
  withSchool,
} from './group-participant-uc.fixture';
import { AcceptGroupJoinUc } from './uc/accept-group-join.uc';
import { ExcludeOutsiderUc } from './uc/exclude-outsider.uc';
import { GetGroupInviteUc } from './uc/get-group-invite.uc';
import { ListGroupOutsidersUc } from './uc/list-group-outsiders.uc';
import { RequestGroupJoinUc } from './uc/request-group-join.uc';

// Шесть UC берут факты человека у `GroupFactsCollector` (Ф6, В7). Ветки сборки —
// в тесте сборщика (TST-08); здесь — сквозная защита от забытой проводки: в
// каждом UC выпускник потока с удалённой темой остаётся без основания, а
// с живой — с основанием (иначе UC сбился бы в «всегда нет»). Основания и
// решения по ним проверяют тесты самих UC.

const HANDLE = '-1001234567890:42';
const GRADUATE = 'a1111111-1111-4111-8111-111111111111';
const LEFT = 'a2222222-2222-4222-8222-222222222222';

type Env = ReturnType<typeof makeEnv>;

/** Мир: выпускник `STREAM` без выбора и ушедший с другого потока — тема `STREAM` удалена или жива. */
function world(topicRemoved: boolean): Env {
  const env = makeEnv();
  env.seedStreams(
    streamOf(
      'completed',
      topicRemoved
        ? { topicRemovedAt: T0 }
        : { topic: { handle: HANDLE, removeAt: T0 } },
    ),
  );
  env.seedStudents(
    studentState('advanced', {
      uuid: GRADUATE,
      streamId: STREAM,
      completionDetails: { nextPreference: 'undecided' },
    }),
    studentState('abandoned', { uuid: LEFT, streamId: OTHER_STREAM }),
  );
  return env;
}

/** Прогоняет UC в мире и отвечает: основание у выпускника осталось? */
type HasBasis = (env: Env) => Promise<boolean>;

const CASES: ReadonlyArray<readonly [string, HasBasis]> = [
  [
    'acceptGroupJoin: вход в обход не записан',
    async (env) => {
      const uc = new AcceptGroupJoinUc(withSchool(env), StreamModuleDef);
      expectOk(await uc.handle({ userId: USER }, system, REQ));
      return env.participants.saved.length === 0;
    },
  ],
  [
    'requestGroupJoin: заявка одобрена по основанию',
    async (env) => {
      const uc = new RequestGroupJoinUc(withSchool(env), StreamModuleDef);
      expectOk(await uc.handle({ userId: USER }, system, REQ));
      return env.participants.saved[0]?.request?.status === 'approved';
    },
  ],
  [
    'getGroupInvite: ссылка отдана',
    async (env) => {
      const uc = new GetGroupInviteUc(
        withSchool(env, { groupInviteUrl: () => GROUP_INVITE }),
        StreamModuleDef,
      );
      return 'inviteUrl' in expectOk(await uc.handle({}, owner, REQ));
    },
  ],
  [
    'excludeOutsider: исключить нельзя (HAS_BASIS)',
    async (env) => {
      env.participants.seed(participantState({ outsider: LISTED }));
      const uc = new ExcludeOutsiderUc(withSchool(env), StreamModuleDef);
      const res = await uc.handle(
        { participantId: PARTICIPANT },
        organizer,
        REQ,
      );
      if (res.ok) return false;
      expectErr(res, 'GROUP_PARTICIPANT_HAS_BASIS');
      return true;
    },
  ],
  [
    'listGroupOutsiders: в списке посторонних его нет',
    async (env) => {
      env.participants.seed(participantState({ outsider: LISTED }));
      const uc = new ListGroupOutsidersUc(withSchool(env), StreamModuleDef);
      return expectOk(await uc.handle({}, organizer, REQ)).length === 0;
    },
  ],
  [
    'listGroupExclusions: исключать не надо',
    async (env) => {
      const uc = new ListGroupExclusionsUc(withSchool(env), StreamModuleDef);
      return (
        expectOk(await uc.handle({ studentId: LEFT }, system, REQ)).length === 0
      );
    },
  ],
];

describe('факты человека группы собирает GroupFactsCollector — во всех шести UC', () => {
  test.each(CASES)(
    '%s: тема потока удалена — основания нет; жива — есть',
    async (_, hasBasis) => {
      const whenRemoved = await hasBasis(world(true));
      const whenLive = await hasBasis(world(false));

      expect({ whenRemoved, whenLive }).toEqual({
        whenRemoved: false,
        whenLive: true,
      });
    },
  );
});
