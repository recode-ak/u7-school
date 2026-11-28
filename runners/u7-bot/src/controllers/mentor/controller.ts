import { MentorStreamCodes } from '../../bridge/mentor-stream-codes';
import { StreamBridgeController } from '../../bridge/stream-bridge-controller';
import type { U7BotActor } from '../../core/u7-bot-app-meta';
import { U7BotController } from '../../core/u7-bot-controller';
import type { BotSession, DialogResponse } from '../../legacy-ui';
import { CreateStreamStory } from './stories/create-stream';
import { MonitorStory } from './stories/monitor';
import { MyStreamsStory } from './stories/my-streams';
import { SubmenuStory } from './stories/submenu';

/**
 * Контроллер mentor — «Инструменты ментора» (S02m, S07-S09).
 *
 * Тонкий реестр — делегирует все действия в U7BotUiStory.
 * Видимость: только роли MENTOR и ADMIN.
 */
export class MentorController extends U7BotController {
  readonly name = 'mentor';

  protected override readonly stories = [
    new SubmenuStory(),
    new MyStreamsStory(),
    new CreateStreamStory(),
    new MonitorStory(),
  ];

  /**
   * Коды прежних менторских карточек из прошлых сообщений
   * (`view-stream-mentor:*`, `activate-stream:*`) — на карточку потока
   * беседы: сторис этих экранов больше нет, а кнопки в истории чата живы.
   */
  override async handleCallback(
    data: string,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    const card = MentorStreamCodes.of(data);
    if (card !== undefined) {
      return { delegate: { path: StreamBridgeController.anchorPath(card) } };
    }
    return super.handleCallback(data, actor, session);
  }
}
