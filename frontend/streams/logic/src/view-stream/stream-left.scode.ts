import { StreamCardScreenDef, StreamLeftScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import { type ActionSteps, type DataOf, ScreenCode } from 'dmg-ui';

type Left = typeof StreamLeftScreenDef;

/**
 * Код «Вы покинули учёбу»: ничего не читает — запись и событие `abandoned`
 * уже в домене, экран только прощается и предлагает карточку потока или
 * главное меню.
 *
 * @see ./stream-left.scode.test.ts
 */
export class StreamLeftScreenCode extends ScreenCode<Left> {
  override readonly actions: Partial<ActionSteps<Left>> = {
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
    mainMenu: {
      done: () => StreamLeftScreenDef.exits.mainMenu.with(),
    },
  };

  override async load(): Promise<Result<DataOf<Left>, DomainError>> {
    return ok({});
  }
}
