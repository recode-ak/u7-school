import type { SchoolRole } from '@u7-scl/domain/user/contract';
import type { STUDENT_GROUP_KEY } from './student-group.const';

/** Ключ сообщества группы студентов школы. */
export type StudentGroupKey = typeof STUDENT_GROUP_KEY;

/** Кого исключить из группы студентов — элемент выхода `listGroupExclusions`. */
export type GroupExclusion = {
  readonly community: StudentGroupKey;
  readonly person: string;
};

/**
 * Основание членства в группе студентов школы (Р-10): `studying` — живая
 * запись, `wants_to_continue` — завершил и выбрал «дальше» или «повторить»,
 * `graduate` — выпускник, чью тему ещё не удалил бот, `school_role` — роль
 * школы (ментор или организатор).
 */
export type GroupBasis =
  | 'studying'
  | 'wants_to_continue'
  | 'graduate'
  | 'school_role';

/**
 * Факты, которых нет в записях пользователя: роли школы и потоки, тему
 * которых удалил бот. Приносит вызывающий — DQS репозиториев и часов не знает.
 */
export type GroupBasisFacts = {
  readonly schoolRoles: readonly SchoolRole[];
  readonly removedTopicStreamIds: ReadonlySet<string>;
};
