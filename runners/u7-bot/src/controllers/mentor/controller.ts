import { MentorStreamCodes } from '../../bridge/mentor-stream-codes';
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
 * Реестр из четырёх сторис; всё прочее — в U7BotUiStory. Видимость: ментор
 * школы или ADMIN; роль `MENTOR` записи прав не даёт.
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
   * (`view-stream-mentor:*`, `activate-stream:*`) перехватываются до сторис:
   * сторис этих экранов больше нет, а кнопки в истории чата живы. Перевод —
   * путь беседы (`MentorStreamCodes`), один делегат: карточка, программа,
   * детали потока или экран монитора.
   */
  override async handleCallback(
    data: string,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    const path = MentorStreamCodes.of(data);
    if (path !== undefined) {
      return { delegate: { path } };
    }
    return super.handleCallback(data, actor, session);
  }
}
