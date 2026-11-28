import type { CommunitySignal } from 'dmg-ui/chat-ui';

/** Исполнитель сообщества в объёме, нужном приёму: сигнал и реакции. */
export type CommunityReceiver = {
  receive(signal: CommunitySignal): Promise<void>;
};

export type OpenSchoolCommunitiesSpec = {
  /** Сообщество школы: ему уходит всё, что не группа студентов. */
  readonly school: CommunityReceiver;
  /** Группа студентов школы: сигналы и реакции. */
  readonly students: CommunityReceiver & { start(): () => void };
  /** Handle группы студентов (`String(school.studentGroup.id)`). */
  readonly studentGroup: string;
};
