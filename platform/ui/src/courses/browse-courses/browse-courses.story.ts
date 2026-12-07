import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { FillQuestionnaireStoryDef } from '../../questionnaire/fill-questionnaire/fill-questionnaire.story';
import { WishCourseStoryDef } from '../wish-course/wish-course.story';
import { CourseCardScreenDef } from './course-card.screen';
import { LessonCardScreenDef } from './lesson-card.screen';
import { ModuleCardScreenDef } from './module-card.screen';
import { ProjectCardScreenDef } from './project-card.screen';
import { StageCardScreenDef } from './stage-card.screen';
// gen:imports

/**
 * Сторис «Каталог курсов»: по экрану на уровень — курс, этап, модуль,
 * проект и урок; исход один — главное меню. Связь с желанием курса —
 * `leads` (желание записывает карточка курса).
 */
export const BrowseCoursesStoryDef = StoryDef.define({
  name: 'browseCourses',
  label: 'Каталог курсов',
  description:
    'Человек смотрит курсы школы и их уровни: этапы, модули, проекты и уроки; на карточке курса выражает желание пройти.',
  hint: 'Смотри, чему учат на курсах, и запишись на подходящий',
  callers: ['user'],
  goal: 'чтобы выбрать курс и увидеть, чему в нём учат',
  start: CourseCardScreenDef,
  screens: [
    CourseCardScreenDef,
    StageCardScreenDef,
    ModuleCardScreenDef,
    ProjectCardScreenDef,
    LessonCardScreenDef,
    // gen:screens
  ],
  outcomes: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек открывает главное меню.',
      exits: [CourseCardScreenDef.exits.mainMenu],
      after: 'home',
    },
  },
  leads: (): readonly AnyStoryDef[] => [
    WishCourseStoryDef,
    FillQuestionnaireStoryDef,
  ],
});
