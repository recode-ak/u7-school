import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { ModuleDef } from 'dmg-core';
import { SweepAbandonedQuestionnairesJobDef } from './questionnaire/job/sweep-abandoned-questionnaires.job';
import { QuestionnaireArDef } from './questionnaire/questionnaire.ar';
import { AbandonUcDef } from './questionnaire/uc/abandon.uc';
import { AnswerUcDef } from './questionnaire/uc/answer.uc';
import { DeclineInviteUcDef } from './questionnaire/uc/decline-invite.uc';
import { GetQuestionnaireUcDef } from './questionnaire/uc/get-questionnaire.uc';
import { GetQuestionnairesByUserUcDef } from './questionnaire/uc/get-questionnaires-by-user.uc';
import { GetRespondentViewUcDef } from './questionnaire/uc/get-respondent-view.uc';
import { GoBackUcDef } from './questionnaire/uc/go-back.uc';
import { KeepAnswerUcDef } from './questionnaire/uc/keep-answer.uc';
import { SendLikertInviteUcDef } from './questionnaire/uc/send-likert-invite.uc';
import { SkipClarificationUcDef } from './questionnaire/uc/skip-clarification.uc';
import { StartByInviteUcDef } from './questionnaire/uc/start-by-invite.uc';
import { StartQuestionnaireUcDef } from './questionnaire/uc/start-questionnaire.uc';

/** Паспорт модуля анкет: агрегат, 12 UC, обход брошенных анкет. */
export const QuestionnaireModuleDef = ModuleDef.define({
  name: 'questionnaire',
  label: 'Анкеты',
  description: 'Анкеты респондентов: запуск, заполнение, завершение.',
  dependsOn: [UserModuleDef],
  aggregates: [QuestionnaireArDef],
  useCases: [
    StartQuestionnaireUcDef,
    SendLikertInviteUcDef,
    StartByInviteUcDef,
    DeclineInviteUcDef,
    AnswerUcDef,
    AbandonUcDef,
    GetQuestionnaireUcDef,
    GetRespondentViewUcDef,
    GetQuestionnairesByUserUcDef,
    GoBackUcDef,
    SkipClarificationUcDef,
    KeepAnswerUcDef,
  ],
  reactions: [],
  jobs: [SweepAbandonedQuestionnairesJobDef],
});
