import { beforeEach, describe, expect, it } from 'bun:test';
import {
  INVITE_AFTER_IDLE_MS,
  RemindIdleQuestionnairesJobDef,
} from '@o-scl/domain/questionnaire';
import { QuestionnaireModuleDef } from '@o-scl/domain/questionnaire/contract';
import { Trace } from 'dmg-core/app';
import { expectOk } from 'dmg-core/testing';
import {
  HOUR,
  makeEnv,
  OWNER_INFO,
  QUESTIONNAIRE,
  RESPONDENT,
  state,
  T0,
} from '../uc/questionnaire-uc.fixture';
import { RemindIdleQuestionnairesJob } from './remind-idle-questionnaires.job';

// Job доменный (D-63): адрес не читает, события — без `telegramId`, по одному на
// запись в UoW; ступень напоминания выбирает `QuestionnaireAr.sweepIdle`.

let env: ReturnType<typeof makeEnv>;

/** Прогон Job в момент `T0 + hours`; события шины — в `env.ctx.published`. */
async function sweepAt(hours: number) {
  env.ctx.setNow(T0 + hours * HOUR);
  const job = new RemindIdleQuestionnairesJob(env.deps, QuestionnaireModuleDef);
  return expectOk(
    await job.handle(Trace.forJob(RemindIdleQuestionnairesJobDef)),
  );
}
const names = () => env.ctx.published.map((e) => e.name.split('.').at(-1));
const ref = (extra: object = {}) => ({
  questionnaireId: QUESTIONNAIRE,
  respondentId: RESPONDENT,
  kind: 'standard',
  ownerInfo: OWNER_INFO,
  ...extra,
});

beforeEach(() => {
  env = makeEnv();
  env.seed(state('in_progress'));
});

describe('RemindIdleQuestionnairesJob — отбор', () => {
  it('ищет простой от первого порога только среди standard', async () => {
    const calls: unknown[] = [];
    const find = env.questionnaires.findIdle;
    env.questionnaires.findIdle = async (params) => {
      calls.push(params);
      return find(params);
    };
    await sweepAt(1);
    expect(calls).toEqual([
      { idleMs: INVITE_AFTER_IDLE_MS, at: T0 + HOUR, kinds: ['standard'] },
    ]);
  });
});

describe('RemindIdleQuestionnairesJob — запись', () => {
  it('30 сут простоя без напоминаний — одно continueInvite, анкета в работе и не закрыта', async () => {
    await sweepAt(30 * 24);
    expect(env.stored()).toMatchObject({ status: 'in_progress' });
    expect(env.stored().abandonReason).toBeUndefined();
    expect(env.events()).toEqual([
      ['questionnaire.questionnaire.continueInvite', ref()],
    ]);
  });

  it('повторный прогон на той же ступени — события нет, запись не пишется', async () => {
    await sweepAt(25);
    await sweepAt(25);
    expect(names()).toEqual(['continueInvite']);
    expect(env.questionnaires.saved).toHaveLength(1);
  });
});
