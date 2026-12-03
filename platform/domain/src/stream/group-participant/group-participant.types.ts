/**
 * Итог записи участника группы: `changed` — запись менялась (версия и
 * `updatedAt` выросли), `unchanged` — повтор сигнала, писать нечего.
 */
export type JoinAdmissionOutcome = 'changed' | 'unchanged';

/** Вход создания участника группы: id записи и человек. */
export type CreateGroupParticipant = {
  readonly uuid: string;
  readonly userId: string;
};
