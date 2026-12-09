import { describe, expect, it } from 'bun:test';
import {
  GetQuestionnairesByUserUcDef,
  StartQuestionnaireUcDef,
  SweepAbandonedQuestionnairesJobDef,
} from '@u7-scl/domain/questionnaire/contract';
import { ModuleFacades, Trace } from 'dmg-core/app';
import {
  expectOk,
  testAppContext,
  testTrace,
  useTempDir,
} from 'dmg-core/testing';
import { QuestionnaireJsonRepo } from './infra/questionnaire.json-repo';
import {
  HOUR,
  OWNER_INFO,
  pool,
  RESPONDENT,
  respondent,
  state,
  systemFor,
  T0,
} from './questionnaire/uc/questionnaire-uc.fixture';
import { createQuestionnaireModule } from './questionnaire.module';

// Smoke модуля (D-127): модуль собран на настоящем json-репозитории во
// временном каталоге и пишет на диск — одна команда через `dispatch`, один
// `runJob`. Реакций у модуля нет, `subscribe` проверять нечего. Сценарии UC —
// в их тестах.

const dir = useTempDir('questionnaire-module-');
const file = () => dir().file('questionnaires.json');

function makeModule() {
  const ctx = testAppContext({ at: T0 });
  const module = createQuestionnaireModule({
    app: ctx.app,
    facades: new ModuleFacades(),
    questionnaires: new QuestionnaireJsonRepo(file()),
  });
  return { module, ctx };
}

/** Анкеты респондента с диска — новым экземпляром репозитория, а не тем, что у модуля. */
const fromDisk = () =>
  new QuestionnaireJsonRepo(file()).findByRespondent(RESPONDENT);

describe('createQuestionnaireModule', () => {
  it('dispatch: startQuestionnaire пишет анкету на диск, getQuestionnairesByUser читает её', async () => {
    const { module } = makeModule();

    const started = expectOk(
      await module.dispatch(
        StartQuestionnaireUcDef.command({
          pool: pool(),
          ownerInfo: OWNER_INFO,
        }),
        systemFor(),
        testTrace(),
      ),
    );

    const [saved] = await fromDisk();
    expect(saved?.view()).toMatchObject({
      uuid: started.questionnaireId,
      status: 'in_progress',
    });
    const list = expectOk(
      await module.dispatch(
        GetQuestionnairesByUserUcDef.command({ userId: RESPONDENT }),
        respondent,
        testTrace(),
      ),
    );
    expect(list.map((q) => q.uuid)).toEqual([started.questionnaireId]);
  });

  it('runJob: анкета, простаивающая 9 ч, закрыта — статус записан на диск', async () => {
    await Bun.write(file(), JSON.stringify([state('in_progress')]));
    const { module, ctx } = makeModule();
    ctx.setNow(T0 + 9 * HOUR);

    const report = await module.runJob(
      SweepAbandonedQuestionnairesJobDef,
      Trace.forJob(SweepAbandonedQuestionnairesJobDef),
    );

    expect(expectOk(report)).toEqual({ processed: 1, failed: 0 });
    const [saved] = await fromDisk();
    expect(saved?.view()).toMatchObject({
      status: 'abandoned',
      abandonReason: 'timeout',
    });
  });
});
