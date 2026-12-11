import { GroupOutsidersDqs } from './group-outsiders.dqs';
import type {
  GroupOutsiderCandidate,
  GroupOutsiderStatus,
} from './group-outsiders.types';

/**
 * DQS «решение по участнику без основания»: исключён, оставлен, ждёт
 * решения или уже не ждёт — вышел из группы или у него появилось основание.
 * «В списке ли» решает `GroupOutsidersDqs`: основания здесь не считаются.
 * Только читает (DOM-07).
 *
 * @see group-outsider-status.dqs.test.ts — порядок статусов
 */
export class GroupOutsiderStatusDqs {
  constructor(private readonly candidate: GroupOutsiderCandidate) {}

  /** Решение по участнику: `excluded`, `kept`, `listed` или `gone`. */
  status(): GroupOutsiderStatus {
    const { participant } = this.candidate;
    if (participant.isExcluded()) return 'excluded';
    if (participant.isKept()) return 'kept';
    const listed = new GroupOutsidersDqs([this.candidate]).outsiders();
    return listed.length > 0 ? 'listed' : 'gone';
  }
}
