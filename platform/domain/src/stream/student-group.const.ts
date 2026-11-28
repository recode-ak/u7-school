/**
 * Ключ сообщества «группа студентов школы» (D-UI-59): нейтрален к
 * мессенджеру — группу выбирает `keyOf` сообщества, а не транспорт. Один на
 * все группы школы: группа студентов у школы одна.
 */
export const STUDENT_GROUP_KEY = 'students';

/** Ключ сообщества группы студентов школы. */
export type StudentGroupKey = typeof STUDENT_GROUP_KEY;

/** Кого исключить из группы студентов — элемент выхода `listGroupExclusions`. */
export type GroupExclusion = {
  readonly community: StudentGroupKey;
  readonly person: string;
};

/**
 * Кого исключить из группы студентов при уходе с потока: при любом уходе
 * исключают ушедшего (Р-10). Оснований ухода у группы пока нет (сам, ментор,
 * бездействие — все равны); п. 12а заменит правило основаниями, и меняется
 * только эта функция.
 */
export function groupExclusionsFor(userId: string): GroupExclusion[] {
  return [{ community: STUDENT_GROUP_KEY, person: userId }];
}
