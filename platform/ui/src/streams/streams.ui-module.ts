import { UiModuleDef } from 'dmg-ui';
import { BrowseStreamsStoryDef } from './browse-streams/browse-streams.story';
import { StreamCatalogScreenDef } from './browse-streams/stream-catalog.screen';
import { StreamCardScreenDef } from './view-stream/stream-card.screen';
import { StreamDetailsScreenDef } from './view-stream/stream-details.screen';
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
    // gen:screens
  ],
  stories: [
    BrowseStreamsStoryDef,
    ViewStreamStoryDef,
    // gen:stories
  ],
  notifications: [
    // gen:notifications
  ],
});
