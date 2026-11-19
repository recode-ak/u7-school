// Вход пакета набора UI (D-OS-1): Def набора, UI-модулей, сторис и экранов,
// реестр кода, типы данных сборки. Код экранов не отдаётся — его лениво
// грузит `OpenSchoolCodes`.

export { OpenSchoolCodes } from './open-school-codes';
export { OpenSchoolUiSetDef } from './open-school-ui.set';
export { ExploreSchoolStoryDef } from './school/explore-school.story';
export { SchoolUiModuleDef } from './school/school.ui-module';
export { SchoolCommunityScreenDef } from './school/school-community.screen';
export type { SchoolFacts } from './school/school-facts.types';
export { SchoolHubScreenDef } from './school/school-hub.screen';
export { SchoolInfoScreenDef } from './school/school-info.screen';
export { SchoolReviewsScreenDef } from './school/school-reviews.screen';
