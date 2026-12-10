import { coursesCodes } from '@u7-scl/fe-courses';
import { homeCodes } from '@u7-scl/fe-home';
import { learningCodes } from '@u7-scl/fe-learning';
import { mentoringCodes } from '@u7-scl/fe-mentoring';
import { peerReviewCodes } from '@u7-scl/fe-peer-review';
import { ProfileCodes } from '@u7-scl/fe-profile';
import { questionnaireCodes } from '@u7-scl/fe-questionnaire';
import { SchoolCodes, type SchoolFacts } from '@u7-scl/fe-school';
import { streamsCodes } from '@u7-scl/fe-streams';
import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { AppCodeLoaders, type CodeLoaders } from 'dmg-ui';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';

/** Сборки кода UI платформы из реестров модулей над сведениями школы (UI-06). */
export class OpenSchoolBotCodes {
  private constructor() {}

  /** Приложение `openSchoolBot` — исполнитель беседы. */
  static of(facts: SchoolFacts): AppCodeLoaders {
    return AppCodeLoaders.of(
      OpenSchoolBotUiAppDef,
      OpenSchoolBotCodes.modules(facts),
    );
  }

  /** Набор целиком — превью и примеры CH-01. */
  static ofSet(facts: SchoolFacts): AppCodeLoaders {
    return AppCodeLoaders.ofSet(
      OpenSchoolUiSetDef,
      OpenSchoolBotCodes.modules(facts),
    );
  }

  private static modules(facts: SchoolFacts): readonly CodeLoaders[] {
    return [
      homeCodes(),
      SchoolCodes.of(facts),
      coursesCodes({ communityUrl: facts.communityGroup.url }),
      streamsCodes({ communityUrl: facts.communityGroup.url }),
      learningCodes(),
      mentoringCodes(),
      peerReviewCodes(),
      questionnaireCodes(),
      ProfileCodes.of({
        communityUrl: facts.communityGroup.url,
        schoolName: facts.name,
      }),
    ];
  }
}
