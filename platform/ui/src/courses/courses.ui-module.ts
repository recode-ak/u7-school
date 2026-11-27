import { UiModuleDef } from 'dmg-ui';
import { AnswerInviteStoryDef } from './answer-invite/answer-invite.story';
import { StreamInviteScreenDef } from './answer-invite/stream-invite.screen';
import { WishInvitedNotificationDef } from './answer-invite/wish-invited.notification';
import { BrowseCoursesStoryDef } from './browse-courses/browse-courses.story';
import { CourseCardScreenDef } from './browse-courses/course-card.screen';
import { LessonCardScreenDef } from './browse-courses/lesson-card.screen';
import { ModuleCardScreenDef } from './browse-courses/module-card.screen';
import { ProjectCardScreenDef } from './browse-courses/project-card.screen';
import { StageCardScreenDef } from './browse-courses/stage-card.screen';
import { WishConfirmedNotificationDef } from './shared/wish-confirmed.notification';
import { CourseWishScreenDef } from './wish-course/course-wish.screen';
import { WishCourseStoryDef } from './wish-course/wish-course.story';
import { ModuleWishScreenDef } from './wish-module/module-wish.screen';
import { WishModuleStoryDef } from './wish-module/wish-module.story';

/** UI-модуль `courses`: каталог курсов и желания пройти курс или модуль. */
export const CoursesUiModuleDef = UiModuleDef.define({
  name: 'courses',
  label: 'Курсы',
  description:
    'Каталог курсов по уровням, желание пройти курс или модуль, анкета и отмена, приглашение на поток и уведомления о желаниях.',
  screens: [
    CourseCardScreenDef,
    StageCardScreenDef,
    ModuleCardScreenDef,
    ProjectCardScreenDef,
    LessonCardScreenDef,
    CourseWishScreenDef,
    ModuleWishScreenDef,
    StreamInviteScreenDef,
  ],
  stories: [
    BrowseCoursesStoryDef,
    WishCourseStoryDef,
    WishModuleStoryDef,
    AnswerInviteStoryDef,
  ],
  notifications: [WishInvitedNotificationDef, WishConfirmedNotificationDef],
});
