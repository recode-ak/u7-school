import { LocalZone } from '@u7-scl/kernel';

/** Момент для сообщений группы студентов: `дд.мм.гггг, чч:мм` по зоне школы, без подписи зоны. */
export class GroupMoment {
  private constructor() {}

  static format(at: number, timeZone: string): string {
    const zone = LocalZone.of(timeZone);
    // `formatInput` отдаёт `YYYY-MM-DDTHH:mm`; время — после «T»
    return `${zone.formatDate(at)}, ${zone.formatInput(at).slice(11)}`;
  }
}
