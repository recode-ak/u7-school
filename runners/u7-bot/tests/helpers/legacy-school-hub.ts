import { buttons } from '../../src/controllers/shared/buttons';
import { Routes } from '../../src/controllers/shared/routes';
import type { U7BotActor } from '../../src/core/u7-bot-app-meta';
import { U7BotController } from '../../src/core/u7-bot-controller';
import { U7BotUiStory } from '../../src/core/u7-bot-ui-story';
import type { MenuButton } from '../../src/core/u7-menu';
import type { BotSession, DialogResponse } from '../../src/legacy-ui';
import { md } from '../../src/shared/markdown';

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
    return this.unknownCommand(action, actor, session);
  }
}

/** Контроллер `school` старого механизма для тестов: одна сторис `hub`. */
export class LegacySchoolHub extends U7BotController {
  readonly name = 'school';

  protected override readonly stories = [new LegacySchoolHubStory()];
}
