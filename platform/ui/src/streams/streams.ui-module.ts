import { UiModuleDef } from 'dmg-ui';
import { BrowseStreamsStoryDef } from './browse-streams/browse-streams.story';
import { StreamCatalogScreenDef } from './browse-streams/stream-catalog.screen';
import { EnrollInStreamStoryDef } from './enroll-in-stream/enroll-in-stream.story';
import { StreamEnrollScreenDef } from './enroll-in-stream/stream-enroll.screen';
import { StreamEnrolledScreenDef } from './enroll-in-stream/stream-enrolled.screen';
import { ProgramLessonScreenDef } from './view-stream/program-lesson.screen';
import { ProgramProjectScreenDef } from './view-stream/program-project.screen';
import { ProgramStepScreenDef } from './view-stream/program-step.screen';
import { StreamCardScreenDef } from './view-stream/stream-card.screen';
import { StreamDetailsScreenDef } from './view-stream/stream-details.screen';
import { StreamLeftScreenDef } from './view-stream/stream-left.screen';
import { StreamProgramScreenDef } from './view-stream/stream-program.screen';
import { ViewStreamStoryDef } from './view-stream/view-stream.story';
// gen:imports

/** UI-модуль `streams`: каталог потоков школы, карточка потока и его детали. */
export const StreamsUiModuleDef = UiModuleDef.define({
  name: 'streams',
  label: 'Потоки',
  description:
    'Потоки школы по статусам, карточка потока с записью и менторскими действиями, детали потока.',
  screens: [
    StreamCatalogScreenDef,
    StreamCardScreenDef,
    StreamDetailsScreenDef,
    StreamProgramScreenDef,
    ProgramProjectScreenDef,
    ProgramLessonScreenDef,
    ProgramStepScreenDef,
    StreamEnrollScreenDef,
    StreamEnrolledScreenDef,
    StreamLeftScreenDef,
    // gen:screens
  ],
  stories: [
    BrowseStreamsStoryDef,
    ViewStreamStoryDef,
    EnrollInStreamStoryDef,
    // gen:stories
  ],
  notifications: [
    // gen:notifications
  ],
});
