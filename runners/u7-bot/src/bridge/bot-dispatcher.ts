import { BRIDGE_ENTER_ID_PREFIX, SCHOOL_BRIDGE } from './bridge.const';
import type { BotDispatcherSpec, UpdateOwner } from './bridge.types';
import { ChatQueues } from './chat-queues';
import { UpdateRoutes } from './update-routes';

/**
 * Единая точка приёма апдейта моста перехода — корневой middleware grammy.
 * В слоте общей очереди чата: ветка владельца апдейта, затем передача
 * собеседника этого апдейта другому механизму — так экран покидаемого
 * механизма гаснет раньше, чем показан новый. Якорь `hold` ставится после
 * ветки беседы, если беседа в этом апдейте написала собеседнику (экран
 * показан), а у старой сессии нет якоря. Флаг записи снимается до ветки и
 * читается после: запись между апдейтами якоря не ставит. Старому —
 * исходный апдейт (подменяет его перехватчик dev), беседе — подменённая копия.
 * @see runners/u7-bot/src/bridge/transition-bridge-story.test.ts
 */
export class BotDispatcher {
  private readonly routes: UpdateRoutes;
  private readonly queues = new ChatQueues();

  constructor(private readonly spec: BotDispatcherSpec) {
    this.routes = new UpdateRoutes(
      spec.legacy,
      spec.communityChat,
      spec.studentChat,
    );
  }

  /** `legacy` — остаток цепочки grammy; его бросок уходит наружу, сбой передачи — нет. */
  async receive(update: unknown, legacy: () => Promise<void>): Promise<void> {
    const chat = UpdateRoutes.chat(
      update,
      this.spec.communityChat,
      this.spec.studentChat,
    );
    const task = () => this.handle(update, legacy);
    await (chat === undefined ? task() : this.queues.run(chat, task));
  }

  /**
   * Апдейты групп идут мимо подмены dev и передач. Передача собеседника
   * апдейта не переживает апдейт: не исполненная — снимается.
   */
  private async handle(
    update: unknown,
    legacy: () => Promise<void>,
  ): Promise<void> {
    const personal = UpdateRoutes.isPrivate(update);
    // Подмена — в слоте: `/persona` предыдущего апдейта чата уже исполнен.
    const seen = personal ? (this.spec.substitute?.(update) ?? update) : update;
    const person = UpdateRoutes.person(seen);
    const owner = this.routes.owner(seen);
    if (personal && person !== undefined) this.spec.writes.take(person);
    try {
      await this.branch(owner, seen, legacy);
    } catch (error) {
      this.drop(person, personal);
      throw error;
    }
    if (personal && person !== undefined) {
      await this.handOff(person, update, owner === 'openSchool');
    } else this.drop(person, personal);
  }

  /** Снимает передачу и (для личного апдейта) отметку записи собеседника без исполнения. */
  private drop(person: number | undefined, personal: boolean): void {
    if (person === undefined) return;
    this.spec.handoffs.take(String(person));
    if (personal) this.spec.writes.take(person);
  }

  private async branch(
    owner: UpdateOwner,
    seen: unknown,
    legacy: () => Promise<void>,
  ): Promise<void> {
    if (owner === 'legacy') await legacy();
    else await this.spec.openSchool.receive(seen);
  }

  /**
   * Исполняет передачу собеседника, записанную веткой; сбой — запись без
   * данных. Без передачи якорь `hold` открывается, когда апдейт обработала
   * беседа, путь не якорь моста и беседа показала экран (см. шапку класса);
   * ввод старой сессии при этом снимается.
   */
  private async handOff(
    person: number,
    update: unknown,
    byOpenSchool: boolean,
  ): Promise<void> {
    const handoff = this.spec.handoffs.take(String(person));
    const shown = this.spec.writes.take(person);
    const updateId = UpdateRoutes.updateId(update);
    if (updateId === undefined) return;
    const dialog = this.spec.legacy.dialogOf(person);
    const holds =
      handoff === undefined &&
      byOpenSchool &&
      shown &&
      !UpdateRoutes.onBridge(dialog?.path);
    if (handoff === undefined && !holds) return;
    try {
      if (handoff === undefined) {
        await this.spec.legacy.open(person, SCHOOL_BRIDGE.hold, updateId);
      } else if (handoff.to === 'legacy') {
        await this.spec.legacy.open(person, handoff.code, updateId);
      } else if (handoff.address !== undefined) {
        await this.spec.openSchool.open(
          String(person),
          `${BRIDGE_ENTER_ID_PREFIX}${updateId}`,
          handoff.address,
        );
      } else {
        await this.spec.openSchool.enter(
          String(person),
          `${BRIDGE_ENTER_ID_PREFIX}${updateId}`,
        );
      }
    } catch (error) {
      this.spec.logger.error(
        'BotDispatcher',
        'сбой передачи между механизмами',
        {
          to: handoff?.to ?? 'hold',
          error: error instanceof Error ? error.name : typeof error,
        },
      );
    }
  }
}
