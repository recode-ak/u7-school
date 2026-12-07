/** Поля события анкеты, которые читают уведомления-напоминания. */
export type ReminderEvent = {
  readonly questionnaireId: string;
  readonly ownerInfo: Readonly<Record<string, unknown>>;
};
