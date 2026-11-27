import { StreamsUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { StreamCatalogView } from './browse-streams/stream-catalog.view';
import { StreamCardView } from './view-stream/stream-card.view';
import { StreamDetailsView } from './view-stream/stream-details.view';
// gen:imports

/** Представления модуля `streams` в канале `chat`. */
export const streamsChatViews = ChatViews.of(StreamsUiModuleDef, [
  StreamCatalogView,
  StreamCardView,
  StreamDetailsView,
  // gen:views
]);
