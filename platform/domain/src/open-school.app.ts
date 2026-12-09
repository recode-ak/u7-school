import { AppDef } from 'dmg-core';
import { CourseModuleDef } from './course/contract';
import { DossierModuleDef } from './dossier/contract';
import { MessagesModuleDef } from './messages/contract';
import { PeerReviewModuleDef } from './peer-review/contract';
import { QuestionnaireModuleDef } from './questionnaire/contract';
import { StreamModuleDef } from './stream/contract';
import { UserModuleDef } from './user/contract';
import { WishModuleDef } from './wish/contract';
// gen:imports

/** Манифест приложения: полный состав модулей (MAN-15). */
export const OpenSchoolAppDef = AppDef.define({
  name: 'open-school',
  label: 'Платформа школ Open School',
  description:
    'Обучение в потоках по курсам: пользователи, учебный контент, анкеты, желания пройти курс, взаимные проверки и досье студента.',
  scale: 'school',
  modules: [
    UserModuleDef,
    CourseModuleDef,
    QuestionnaireModuleDef,
    StreamModuleDef,
    WishModuleDef,
    PeerReviewModuleDef,
    DossierModuleDef,
    MessagesModuleDef,
    // gen:modules
  ],
});
