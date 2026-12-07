import { HomeMenuScreenDef, HomeUiModuleDef } from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
// gen:imports

/** Реестр кода модуля `home`. */
export const homeCodes = (): CodeLoaders =>
  CodeLoaders.of(HomeUiModuleDef, [
    CodeLoader.screen(
      HomeMenuScreenDef,
      async () =>
        new (await import('./open-menu/home-menu.scode')).HomeMenuScreenCode(),
    ),
    // gen:codes
  ]);
