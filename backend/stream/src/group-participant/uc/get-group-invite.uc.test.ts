import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import {
  OTHER_ID,
  owner,
  studentState,
} from '../../student/uc/student-uc.fixture';
import {
  anonymous,
  approvedBy,
  eventsOf,
  GROUP_INVITE,
  makeEnv,
  participantState,
  REQ,
  studying,
  USER,
  withSchool,
} from '../group-participant-uc.fixture';
import { GetGroupInviteUc } from './get-group-invite.uc';

// Ссылка школы на группу студентов для своих экранов (В8, Р-14): отдаётся,
// только если у вызывающего есть основание, и только если школа её задала;
// иначе — пусто, ошибок нет. Какие основания бывают (студент, выпускник, роль,
// решение организатора) — `group-bases.dqs.test.ts`; здесь — свои обязанности
// UC: чьи записи, роли и запись участника читаются (вызывающего, без `userId`
// во входе), что ссылка берётся у порта школы, что ничего не пишется.

let env: ReturnType<typeof makeEnv>;

const ask = (school: Parameters<typeof withSchool>[1] = {}, caller = owner) =>
  new GetGroupInviteUc(withSchool(env, school), StreamModuleDef).handle(
    {},
    caller,
    REQ,
  );

/** Школа с заданной ссылкой на группу студентов. */
const WITH_LINK = { groupInviteUrl: () => GROUP_INVITE };

beforeEach(() => {
  env = makeEnv();
  env.seedStudents();
});

describe('GetGroupInviteUc', () => {
  it('основание есть (живая запись студента), ссылка у школы есть: отдаётся ссылка школы', async () => {
    env.seedStudents(studying());

    expect(expectOk(await ask(WITH_LINK))).toEqual({ inviteUrl: GROUP_INVITE });
  });

  it('основания нет: ссылки нет, ключа inviteUrl в ответе тоже', async () => {
    const res = expectOk(await ask(WITH_LINK));

    expect(res).toEqual({});
    expect('inviteUrl' in res).toBe(false);
  });

  it('основание есть, ссылки у школы нет: пусто, без ошибки', async () => {
    env.seedStudents(studying());

    const res = expectOk(await ask());

    expect(res).toEqual({});
    expect('inviteUrl' in res).toBe(false);
  });

  it('принятый организатором, записи студента нет: ссылка отдаётся — запись участника вызывающего читается', async () => {
    env.participants.seed(
      participantState({ request: approvedBy('organizer') }),
    );

    expect(expectOk(await ask(WITH_LINK))).toEqual({ inviteUrl: GROUP_INVITE });
  });

  it('роль школы — основание: роли читаются портом по userId вызывающего', async () => {
    const asked: string[] = [];

    const res = expectOk(
      await ask({
        ...WITH_LINK,
        rolesOf: (userId) => {
          asked.push(userId);
          return ['MENTOR'];
        },
      }),
    );

    expect(asked).toEqual([USER]);
    expect(res).toEqual({ inviteUrl: GROUP_INVITE });
  });

  it('чужое основание не в счёт: запись студента есть у другого человека, у вызывающего нет — пусто', async () => {
    env.seedStudents(studentState('active', { userId: OTHER_ID }));

    expect(expectOk(await ask(WITH_LINK))).toEqual({});
  });

  it('вызывающий — гость: UNAUTHORIZED, ссылки нет', async () => {
    env.seedStudents(studying());

    // Тип вызывающего задан Def (`callers: user`), гость в него не входит:
    // приведение — как у соседних UC (`get-stream-enrollment-key.uc.test.ts`).
    expectErr(await ask(WITH_LINK, anonymous as never), 'UNAUTHORIZED');
  });

  it('читает и ничего не пишет: ни записи участника и студента, ни событий', async () => {
    env.seedStudents(studying());

    expectOk(await ask(WITH_LINK));

    expect(env.participants.saved).toEqual([]);
    expect(env.students.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });
});
