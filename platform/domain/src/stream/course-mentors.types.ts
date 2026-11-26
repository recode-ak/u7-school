/** Ответ модуля курсов на один модуль: какие из курсов-кандидатов его включают. */
export type ModuleCourses = {
  readonly moduleId: string;
  readonly courseIds: readonly string[];
};
