import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectOk } from 'dmg-core/testing';
import { owner, stranger } from '../../student/uc/student-uc.fixture';
import {
  DECLINED,
  EXCLUDED,
  GROUP_INVITE,
  makeEnv,
  participantState,
  REQ,
  withSchool,
} from '../group-participant-uc.fixture';
import { GetGroupRequestLinkUc } from './get-group-request-link.uc';

// Ссылка школы на группу с заявкой — тому, о ком у школы есть запись
// участника группы (был в группе или подавал заявку); основания не
// спрашиваются. Нет записи или ссылки у школы — пусто, без ошибки. Своя
// обязанность UC — чья запись читается (вызывающего, `userId` во входе нет)
// и что ссылка берётся у порта школы.

let env: ReturnType<typeof makeEnv>;

const ask = (school: Parameters<typeof withSchool>[1] = {}, caller = owner) =>
  new GetGroupRequestLinkUc(withSchool(env, school), StreamModuleDef).handle(
    {},
    caller,
    REQ,
  );

/** Школа с заданной ссылкой на группу студентов. */
const WITH_LINK = { groupInviteUrl: () => GROUP_INVITE };

beforeEach(() => {
  env = makeEnv();
});

describe('GetGroupRequestLinkUc', () => {
  it.each([
    ['исключён', { outsider: EXCLUDED }],
    ['исключён и уже вышел из группы (вход снят)', {}],
    ['заявка отклонена', { request: DECLINED }],
  ] as const)(
    'запись участника есть (%s), ссылка у школы есть: отдаётся requestUrl',
    async (_, extra) => {
      env.participants.seed(participantState(extra));

      expect(expectOk(await ask(WITH_LINK))).toEqual({
        requestUrl: GROUP_INVITE,
      });
    },
  );

  it('записи участника нет: пусто, без ключа requestUrl', async () => {
    const res = expectOk(await ask(WITH_LINK));

    expect(res).toEqual({});
    expect('requestUrl' in res).toBe(false);
  });

  it('запись есть, ссылки у школы нет: пусто, без ошибки', async () => {
    env.participants.seed(participantState({ outsider: EXCLUDED }));

    const res = expectOk(await ask());

    expect(res).toEqual({});
    expect('requestUrl' in res).toBe(false);
  });

  it('чужая запись не в счёт: запись есть у другого человека, у вызывающего нет — пусто', async () => {
    env.participants.seed(participantState({ outsider: EXCLUDED }));

    expect(expectOk(await ask(WITH_LINK, stranger))).toEqual({});
  });
});
