import {
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamDetailsScreenDef,
  StreamsUiModuleDef,
} from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
// gen:imports

/** Реестр кода модуля `streams`. */
export const streamsCodes = (): CodeLoaders =>
  CodeLoaders.of(StreamsUiModuleDef, [
    CodeLoader.screen(
      StreamCatalogScreenDef,
      async () =>
        new (
          await import('./browse-streams/stream-catalog.scode')
        ).StreamCatalogScreenCode(),
    ),
    CodeLoader.screen(
      StreamCardScreenDef,
      async () =>
        new (
          await import('./view-stream/stream-card.scode')
        ).StreamCardScreenCode(),
    ),
    CodeLoader.screen(
      StreamDetailsScreenDef,
      async () =>
        new (
          await import('./view-stream/stream-details.scode')
        ).StreamDetailsScreenCode(),
    ),
    // gen:codes
  ]);
