import type { SchoolRole } from '@u7-scl/domain/user/contract';

/**
 * Роли людей в школе по спискам сборки (Р1-2): менторы и организаторы —
 * uuid'ы, которые задаёт `U7_SCHOOL_STATIC` (тесты и скрипты — порт школы).
 * Роль `MENTOR` записи пользователя на права больше не влияет.
 */
export class SchoolRoster {
  private readonly mentors: ReadonlySet<string>;
  private readonly organizers: readonly string[];

  constructor(mentorIds: readonly string[], organizerIds: readonly string[]) {
    this.mentors = new Set(mentorIds);
    this.organizers = [...organizerIds];
  }

  /** Роли человека в школе; посторонний — пусто. */
  rolesOf(userId: string): SchoolRole[] {
    const roles: SchoolRole[] = [];
    if (this.mentors.has(userId)) roles.push('MENTOR');
    if (this.organizers.includes(userId)) roles.push('ORGANIZER');
    return roles;
  }

  /** Организаторы школы в порядке списка — получатели групповых уведомлений. */
  organizerIds(): readonly string[] {
    return this.organizers;
  }
}
