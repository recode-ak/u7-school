import type { GroupParticipantAr } from '@u7-scl/domain/stream';
import type { Repository } from 'dmg-core/app';

/** Порт репозитория участников группы студентов: принимает и возвращает Ar (API-03). */
export type GroupParticipantRepo = Repository<GroupParticipantAr> & {
  /** Запись участника по UUID. */
  findById(uuid: string): Promise<GroupParticipantAr | undefined>;

  /**
   * Участники с записью о входе в обход — в том числе исключённые: кто виден в
   * списке, решает `GroupOutsidersDqs`.
   */
  findOutsiders(): Promise<GroupParticipantAr[]>;

  /** Участники, чья заявка ждёт решения. */
  findPendingRequests(): Promise<GroupParticipantAr[]>;
};
