import type { U7BotActor } from '@u7-scl/bot/u7-bot-app-meta';
import { U7BotController } from '@u7-scl/bot/u7-bot-controller';
import { U7BotUiStory } from '@u7-scl/bot/u7-bot-ui-story';
import type { MenuButton } from '@u7-scl/bot/u7-menu';
import { md } from '@u7-scl/core/shared';
import type { BotSession, DialogResponse } from '@u7-scl/core/ui';
import { buttons } from '../../src/controllers/shared/buttons';
import { Routes } from '../../src/controllers/shared/routes';

/**
 * Минимум старого хаба «Школа» для тестов механизма старого транспорта:
 * им «Школа» нужна как «любой второй диалог» и путь к каталогу потоков.
 * Без разметки и данных домена. Уходит со старым механизмом (T-DEBT-18).
 */
class LegacySchoolHubStory extends U7BotUiStory {
  readonly name = 'hub';

  override async menuButtons(_actor: U7BotActor): Promise<MenuButton[]> {
    return [
      {
        kind: 'callback',
        text: '🏫 Школа',
        action: this.cb('open'),
        priority: 10,
        description:
          '🏫 Школа — визитная карточка, менторы, потоки и сообщество',
      },
    ];
  }

  async handleCallback(
    action: string,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    if (action === 'open') {
      return this.screen(
        md`🏫 U7 School`,
        this.kb([
          [this.btn('📚 Потоки', Routes.stream.catalogList)],
          [buttons.mainMenu()],
        ]),
      );
    }
    if (action === 'streams') {
      return { delegate: { path: Routes.stream.catalogList } };
    }
    return this.unknownCommand(action, actor, session);
  }
}

/** Контроллер `school` старого механизма для тестов: одна сторис `hub`. */
export class LegacySchoolHub extends U7BotController {
  readonly name = 'school';

  protected override readonly stories = [new LegacySchoolHubStory()];
}
