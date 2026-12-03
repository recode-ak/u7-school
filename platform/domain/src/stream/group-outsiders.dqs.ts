import { GroupBasesDqs } from './group-bases.dqs';
import type {
  GroupOutsider,
  GroupOutsiderCandidate,
} from './group-outsiders.types';

/**
 * DQS «посторонние в группе студентов школы» (В4, П-8): из кандидатов —
 * участников с записью о входе в обход — остаются те, кто сейчас в списке и у
 * кого нет ни одного основания. Основания считает `GroupBasesDqs` по записям
 * и фактам каждого кандидата; принятый организатором — основание. Порядок — по
 * `since` (раньше вошёл — выше), при равенстве — как пришли кандидаты.
 * Только читает (DOM-14).
 *
 * @see group-outsiders.dqs.test.ts — отбор, порядок, основания
 */
export class GroupOutsidersDqs {
  constructor(private readonly candidates: readonly GroupOutsiderCandidate[]) {}

  /** Список посторонних: участники без основания, первым — вошедший раньше. */
  outsiders(): GroupOutsider[] {
    return this.candidates
      .flatMap((candidate) => this.entryOf(candidate))
      .sort((left, right) => left.since - right.since);
  }

  /** Строка списка для кандидата; пусто — он в списке не виден. */
  private entryOf({
    participant,
    records,
    facts,
  }: GroupOutsiderCandidate): GroupOutsider[] {
    const since = participant.outsiderSince();
    if (!participant.isOutsider() || since === undefined) return [];
    const hasBasis = new GroupBasesDqs(records, {
      ...facts,
      admittedByOrganizer: participant.isAdmittedByOrganizer(),
    }).hasBasis();
    if (hasBasis) return [];
    return [
      {
        participantId: participant.uuid,
        userId: participant.personId(),
        since,
      },
    ];
  }
}
