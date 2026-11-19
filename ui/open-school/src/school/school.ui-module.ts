import { UiModuleDef } from 'dmg-ui';
import { ExploreSchoolStoryDef } from './explore-school.story';
import { SchoolCommunityScreenDef } from './school-community.screen';
import { SchoolHubScreenDef } from './school-hub.screen';
import { SchoolInfoScreenDef } from './school-info.screen';
import { SchoolReviewsScreenDef } from './school-reviews.screen';

/** UI-модуль школы: четыре экрана и одна сторис. */
export const SchoolUiModuleDef = UiModuleDef.define({
  name: 'school',
  label: 'Школа',
  description:
    'Визитная карточка школы: контакты, отзывы о менторах и сообщество.',
  screens: [
    SchoolHubScreenDef,
    SchoolInfoScreenDef,
    SchoolReviewsScreenDef,
    SchoolCommunityScreenDef,
  ],
  stories: [ExploreSchoolStoryDef],
});
