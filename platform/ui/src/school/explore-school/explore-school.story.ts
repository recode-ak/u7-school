import { StoryDef } from 'dmg-ui';
import { SchoolCommunityScreenDef } from './school-community.screen';
import { SchoolHubScreenDef } from './school-hub.screen';
import { SchoolInfoScreenDef } from './school-info.screen';
import { SchoolReviewsScreenDef } from './school-reviews.screen';

/** Сторис «Знакомство со школой»: хаб, сведения, отзывы и сообщество; исходы — потоки и главное меню. */
export const ExploreSchoolStoryDef = StoryDef.define({
  name: 'exploreSchool',
  label: 'Знакомство со школой',
  description:
    'Человек смотрит визитную карточку школы, её контакты и отзывы о менторах.',
  hint: 'Кто мы, где учим и что говорят выпускники',
  callers: ['user'],
  goal: 'чтобы узнать школу и решить, где учиться',
  start: SchoolHubScreenDef,
  screens: [
    SchoolHubScreenDef,
    SchoolInfoScreenDef,
    SchoolReviewsScreenDef,
    SchoolCommunityScreenDef,
  ],
  outcomes: {
    streams: {
      label: 'К потокам',
      description: 'Человек пошёл выбирать поток школы.',
      exits: [SchoolHubScreenDef.exits.streams],
    },
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню.',
      exits: [SchoolHubScreenDef.exits.mainMenu],
    },
  },
});
