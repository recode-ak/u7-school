/** Запись пользователя `users/users.json` — поля, которые читает рассылка. */
export type AudienceUser = {
  readonly uuid: string;
  readonly telegramId: number;
  readonly directChannel?: string;
};

/** Запись студента `streams/students.json`: чей и в каком статусе. */
export type AudienceStudent = {
  readonly userId: string;
  readonly status: string;
};

/** Запись анкеты `questionnaires/questionnaires.json`: чья и в каком статусе. */
export type AudienceQuestionnaire = {
  readonly respondentId: string;
  readonly status: string;
};

/** Данные для выбора адресатов — как лежат в `DB_DIR`. */
export type AudienceData = {
  readonly users: readonly AudienceUser[];
  readonly students: readonly AudienceStudent[];
  readonly questionnaires: readonly AudienceQuestionnaire[];
};

/** Группа адресата, по порядку рассылки: студенты, затем анкета, затем остальные. */
export type AudienceGroup = 'student' | 'questionnaire' | 'other';

export type AudienceRecipient = {
  readonly chatId: number;
  readonly group: AudienceGroup;
};

/** Число адресатов по группам — для сухого прогона. */
export type AudienceCounts = Readonly<Record<AudienceGroup, number>>;
