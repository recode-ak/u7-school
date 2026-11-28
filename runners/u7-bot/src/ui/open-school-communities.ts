import type { CommunitySignal } from 'dmg-ui/chat-ui';

/** Исполнитель сообщества в объёме, нужном приёму: сигнал и реакции. */
type Receiver = {
  receive(signal: CommunitySignal): Promise<void>;
};

export type OpenSchoolCommunitiesSpec = {
  /** Сообщество школы: ему уходит всё, что не группа студентов. */
  readonly school: Receiver;
  /** Группа студентов школы: сигналы и реакции. */
  readonly students: Receiver & { start(): () => void };
  /** Handle группы студентов (`String(school.studentGroup.id)`). */
  readonly studentGroup: string;
};

/**
 * Приём сигналов двух сообществ школы (`TelegramUpdates.communities`): у
 * приложения два исполнителя — школьный и группы студентов, потому что
 * `Communities` выбирает манифест по виду сигнала и вызывает все подошедшие с
 * одним ключом сообщества. Сигнал группы студентов — исполнителю группы,
 * остальное (в том числе чужие группы) — школьному, как раньше.
 *
 * Реакции подписывает `start` один раз; повтор без `stop` в пакете бросил бы.
 */
export class OpenSchoolCommunities {
  private readonly spec: OpenSchoolCommunitiesSpec;
  private stopReactions: (() => void) | undefined;

  constructor(spec: OpenSchoolCommunitiesSpec) {
    this.spec = spec;
  }

  /** Сигнал мессенджера — исполнителю своей группы. Не бросает: бросок исполнителя — `error` узла бесед. */
  receive(signal: CommunitySignal): Promise<void> {
    return signal.community === this.spec.studentGroup
      ? this.spec.students.receive(signal)
      : this.spec.school.receive(signal);
  }

  /** Подписывает реакции группы студентов; повторный вызов ничего не делает. */
  start(): void {
    if (this.stopReactions !== undefined) return;
    this.stopReactions = this.spec.students.start();
  }

  /** Снимает подписку; безопасно без `start` и повторно. */
  stop(): void {
    this.stopReactions?.();
    this.stopReactions = undefined;
  }
}
