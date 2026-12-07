import type { Bot, Context } from 'grammy';
import { ChatQueues } from './chat-queues';
import type {
  UpdateDispatcherInstallSpec,
  UpdateDispatcherSpec,
} from './update-dispatcher.types';
import { UpdateKeys } from './update-keys';

/**
 * Единая дверь приёма апдейтов бота. В слоте очереди чата: команда панели dev
 * или подмена автора (только личные апдейты), затем `/log_level` по
 * подменённому апдейту, затем беседа. Апдейты групп идут беседе исходными;
 * очереди групп сообщества и студентов независимы, у прочих групп очереди нет.
 * Ответы команд идут в чат исходного апдейта.
 */
export class UpdateDispatcher {
  private readonly queues = new ChatQueues();

  constructor(private readonly spec: UpdateDispatcherSpec) {}

  /** Ставит диспетчер единственным middleware бота и общий обработчик ошибок. */
  static install(bot: Bot<Context>, spec: UpdateDispatcherInstallSpec): void {
    const dispatcher = new UpdateDispatcher({
      ...spec,
      reply: async (chat, text) => {
        await bot.api.sendMessage(chat, text);
      },
    });
    bot.use((ctx) => dispatcher.receive(ctx.update));
    bot.catch((error) => {
      spec.logger.error('UpdateDispatcher', 'необработанная ошибка бота', {
        error:
          error.error instanceof Error ? error.error.name : typeof error.error,
      });
    });
  }

  /** Бросок беседы (по её контракту недостижим) уходит вызывающему. */
  async receive(update: unknown): Promise<void> {
    const chat = UpdateKeys.chat(
      update,
      this.spec.communityChat,
      this.spec.studentChat,
    );
    const task = () => this.handle(update, chat);
    await (chat === undefined ? task() : this.queues.run(chat, task));
  }

  private async handle(
    update: unknown,
    chat: number | undefined,
  ): Promise<void> {
    const { dev, admin, bot } = this.spec;
    const personal = UpdateKeys.isPrivate(update);
    if (dev && personal) {
      const command = dev.command(update);
      if (command !== null) {
        await this.reply(chat, command);
        return;
      }
    }
    const seen = dev && personal ? dev.substitute(update) : update;
    if (admin?.matches(seen)) {
      const answer = admin.answer(seen);
      if (answer !== undefined) await this.reply(chat, answer);
      return;
    }
    await bot.receive(seen);
  }

  /** Сбой отправки не бросается: в лог только имя ошибки (в тексте — адрес Bot API с токеном). */
  private async reply(chat: number | undefined, text: string): Promise<void> {
    if (chat === undefined) return;
    try {
      await this.spec.reply(chat, text);
    } catch (error) {
      this.spec.logger.warn('UpdateDispatcher', 'ответ не отправлен', {
        error: error instanceof Error ? error.name : typeof error,
      });
    }
  }
}
