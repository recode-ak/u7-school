import type { ReadonlyAr, Result, Timestamp } from 'dmg-core';
import { GroupBasesDqs } from './group-bases.dqs';
import type { GroupParticipantAr } from './group-participant/group-participant.ar';
import type { JoinAdmissionOutcome } from './group-participant/group-participant.types';
import type { StudentAr } from './student/student.ar';
import type { GroupPersonFacts } from './student-group.types';

/**
 * DCS «вступление в группу студентов школы» (В2, В4 с П-8): считает
 * основания `GroupBasesDqs` и отдаёт агрегату участника только флаг
 * `hasBasis` — какие именно основания, агрегат не знает. Принятый
 * организатором — основание, DCS берёт его из самого участника и добавляет
 * к фактам вызывающего.
 *
 * @see group-admission.dcs.test.ts — заявка и вступление по основаниям
 */
export class GroupAdmissionDcs {
  constructor(
    private readonly participant: GroupParticipantAr,
    private readonly records: readonly ReadonlyAr<StudentAr>[],
    private readonly facts: GroupPersonFacts,
  ) {}

  /** Заявка на вход: основание есть — одобряется сама, иначе ждёт решения. */
  requestJoin(at: Timestamp): Result<JoinAdmissionOutcome, never> {
    return this.participant.requestJoin(this.hasBasis(), at);
  }

  /** Вступление в группу: без основания человек попадает в посторонние. */
  noteJoined(at: Timestamp): Result<JoinAdmissionOutcome, never> {
    return this.participant.noteJoined(this.hasBasis(), at);
  }

  /** Основания участника: записи человека, роли школы и решение организатора. */
  private hasBasis(): boolean {
    return new GroupBasesDqs(this.records, {
      ...this.facts,
      admittedByOrganizer: this.participant.isAdmittedByOrganizer(),
    }).hasBasis();
  }
}
