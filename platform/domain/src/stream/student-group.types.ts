import type { STUDENT_GROUP_KEY } from './student-group.const';

/** Ключ сообщества группы студентов школы. */
export type StudentGroupKey = typeof STUDENT_GROUP_KEY;

/** Кого исключить из группы студентов — элемент выхода `listGroupExclusions`. */
export type GroupExclusion = {
  readonly community: StudentGroupKey;
  readonly person: string;
};
