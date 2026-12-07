import { afterAll, beforeEach, describe, expect, it } from 'bun:test';
import {
  AbandonUcDef,
  AnswerUcDef,
  DeclineInviteUcDef,
  GetQuestionnairesByUserUcDef,
  GetQuestionnaireUcDef,
  GetRespondentViewUcDef,
  SendLikertInviteUcDef,
  StartByInviteUcDef,
  StartQuestionnaireUcDef,
} from '@u7-scl/domain/questionnaire/contract';
import { type AppContext, ModuleFacades } from 'dmg-core/app';
import {
  expectErr,
  expectOk,
  TempDir,
  testAppContext,
  testTrace,
} from 'dmg-core/testing';
import { QuestionnaireJsonRepo } from './infra/questionnaire.json-repo';
import type { QuestionnaireRepoFake } from './questionnaire/questionnaire.repo.fake';
import {
  likertPool,
  OWNER_INFO,
  pool,
  RESPONDENT,
  respondent,
  systemFor,
} from './questionnaire/uc/questionnaire-uc.fixture';
import { createQuestionnaireModule } from './questionnaire.module';

// Модуль анкет на DMG: заменяет адаптерный тест над legacy-фасадом
// (`QuestionnaireLegacy`, `startStandard`). Smoke каждого UC — на реальном
// репозитории во временном каталоге.

let app: AppContext;
beforeEach(() => {
  app = testAppContext().app;
});

const moduleOn = (repo: QuestionnaireRepoFake | QuestionnaireJsonRepo) =>
  createQuestionnaireModule({
    app,
    facades: new ModuleFacades(),
    questionnaires: repo,
  });

describe('smoke: каждый UC на реальном репозитории (временный каталог)', () => {
  const dir = TempDir.create('questionnaire-module-test-');
  afterAll(() => dir.dispose());

  it('запуск (с id) → два ответа → завершение → список; likert → отказ; abandon; get*', async () => {
    const repo = new QuestionnaireJsonRepo(dir.file('questionnaires.json'));
    const mod = moduleOn(repo);

    const started = expectOk(
      await mod.dispatch(
        StartQuestionnaireUcDef.command({
          pool: pool(),
          ownerInfo: OWNER_INFO,
        }),
        systemFor(),
        testTrace(),
      ),
    );
    expectOk(
      await mod.dispatch(
        SendLikertInviteUcDef.command({ pool: likertPool(), ownerInfo: {} }),
        systemFor(),
        testTrace(),
      ),
    );

    const list = expectOk(
      await mod.dispatch(
        GetQuestionnairesByUserUcDef.command({ userId: RESPONDENT }),
        respondent,
        testTrace(),
      ),
    );
    expect(list.map((q) => q.kind)).toEqual(['standard', 'likert']);
    const [standard, likert] = list;
    if (!standard || !likert) throw new Error('анкеты не созданы');
    const id = (questionnaireId: string) => ({ questionnaireId });
    expect(started).toEqual({ questionnaireId: standard.uuid });

    const first = expectOk(
      await mod.dispatch(
        GetRespondentViewUcDef.command(id(standard.uuid)),
        respondent,
        testTrace(),
      ),
    );
    expect(first.question).toMatchObject({ code: 'q1', index: 1, total: 2 });
    expect(
      expectOk(
        await mod.dispatch(
          AnswerUcDef.command({
            ...id(standard.uuid),
            questionCode: 'q1',
            answer: 'yes',
          }),
          respondent,
          testTrace(),
        ),
      ),
    ).toEqual({});
    const second = expectOk(
      await mod.dispatch(
        GetRespondentViewUcDef.command(id(standard.uuid)),
        respondent,
        testTrace(),
      ),
    );
    expect(second.question).toMatchObject({ code: 'q2', index: 2, total: 2 });
    expect(
      expectOk(
        await mod.dispatch(
          AnswerUcDef.command({
            ...id(standard.uuid),
            questionCode: 'q2',
            answer: 'ok',
          }),
          respondent,
          testTrace(),
        ),
      ),
    ).toEqual({});
    expect(
      expectOk(
        await mod.dispatch(
          GetRespondentViewUcDef.command(id(standard.uuid)),
          respondent,
          testTrace(),
        ),
      ),
    ).toMatchObject({ status: 'completed' });
    expect(
      expectOk(
        await mod.dispatch(
          GetQuestionnaireUcDef.command(id(standard.uuid)),
          respondent,
          testTrace(),
        ),
      ).status,
    ).toBe('completed');

    expect(
      expectOk(
        await mod.dispatch(
          StartByInviteUcDef.command(id(likert.uuid)),
          respondent,
          testTrace(),
        ),
      ),
    ).toEqual({});
    expectOk(
      await mod.dispatch(
        AbandonUcDef.command(id(likert.uuid)),
        respondent,
        testTrace(),
      ),
    );
    expectErr(
      await mod.dispatch(
        DeclineInviteUcDef.command(id(likert.uuid)),
        respondent,
        testTrace(),
      ),
      'QUESTIONNAIRE_NOT_INVITED',
    );
  });
});
