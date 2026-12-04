/**
 * Выбор «что дальше» выпускника — поля события `student.nextPreferenceChosen`,
 * которые нужны желаниям: кто, после какого потока, его модуль и выбор.
 */
export type NextChoice = {
  readonly userId: string;
  readonly streamId: string;
  readonly moduleId: string;
  readonly preference: 'wants_next' | 'wants_repeat' | 'undecided';
};

/**
 * Ответ модуля курсов о месте модуля: следующий модуль программы. Нет поля —
 * модуль последний; нет ответа — модуль вне опубликованных курсов.
 */
export type NextModulePlace = { readonly nextModuleId?: string } | undefined;
