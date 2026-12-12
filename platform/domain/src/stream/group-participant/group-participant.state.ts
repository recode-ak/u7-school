import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';

/** Статус заявки на вход: ждёт решения, одобрена, отклонена. */
export const GroupJoinRequestStatus = F.picklist(
  ['pending', 'approved', 'declined'],
  'статуса заявки на вход в группу',
);

/** Предел длины слова организатора — после обрезки краёв. */
const ORGANIZER_NOTE_MAX_LENGTH = 500;

/**
 * Слово организатора человеку: края обрезаются, пустое после обрезки — «слова
 * нет» (`undefined`), не ошибка. Смысл и описание стоят до преобразования:
 * JSON Schema обрывается на первом `transform`. Общее для отказа в заявке и
 * исключения из группы.
 */
export const OrganizerNoteVo = v.pipe(
  F.meaning(v.string(), {
    label: 'Слово организатора',
    hint: 'Его увидит человек',
  }),
  v.description('Необязательное слово организатора — для человека'),
  v.transform((value) => value.trim() || undefined),
  v.check(
    (value) => value === undefined || value.length <= ORGANIZER_NOTE_MAX_LENGTH,
    `Слово организатора — не длиннее ${ORGANIZER_NOTE_MAX_LENGTH} символов`,
  ),
);

/**
 * Заявка на вход в группу студентов школы: ждёт решения, одобрена (сама по
 * основанию или организатором) либо отклонена. `by` — чьё решение одобрило
 * заявку; у ждущей и отклонённой его нет. `note` — слово организатора при
 * отказе, если он его написал. `lingerNoticedAt` — пометка «ещё ждёт»: подавшему
 * и организаторам сказали о задержке, один раз на заявку; повторная заявка
 * перезаписывает запись вместе с пометкой.
 */
export const GroupJoinRequestVo = v.pipe(
  v.object({
    status: GroupJoinRequestStatus,
    by: v.optional(
      F.picklist(['basis', 'organizer'], 'основания одобрения заявки'),
    ),
    requestedAt: F.timestamp('подачи заявки'),
    decidedAt: v.optional(F.timestamp('решения по заявке')),
    note: v.optional(
      F.string('Слово организатора при отказе — его увидит подавший'),
    ),
    lingerNoticedAt: v.optional(
      F.timestamp(
        'когда подавшему и организаторам сказали, что заявка ждёт дольше срока',
      ),
    ),
  }),
  v.description('Заявка на вход в группу студентов школы'),
);

/**
 * Вход в группу студентов школы без основания: время входа, время
 * исключения и время решения оставить. Исключённый остаётся в записи —
 * повторный вход пишет новую дату; оставленный остаётся в записи, пока не
 * выйдет из группы. `note` — слово организатора при исключении, если он его
 * написал; уходит вместе с прежним входом.
 */
export const GroupOutsiderVo = v.pipe(
  v.object({
    since: F.timestamp('входа в группу без основания'),
    excludedAt: v.optional(F.timestamp('исключения из группы')),
    keptAt: v.optional(F.timestamp('решения организатора оставить участника')),
    note: v.optional(
      F.string('Слово организатора при исключении — его увидит исключённый'),
    ),
  }),
  v.description('Вход в группу студентов школы без основания'),
);

/**
 * Entity участника группы студентов школы: запись на человека, в ней
 * заявка и вход в обход. Записи без полей читаются: нет `updatedAt` →
 * `createdAt`, нет `version` → 0 (D-36).
 */
export const GroupParticipantState = v.object({
  ...BaseEntityFields,
  userId: F.uuid('пользователя'),
  request: v.optional(GroupJoinRequestVo),
  outsider: v.optional(GroupOutsiderVo),
});

export type GroupParticipantState = v.InferOutput<typeof GroupParticipantState>;
export type GroupJoinRequest = GroupParticipantState['request'];
export type GroupJoinRequestStatus = v.InferOutput<
  typeof GroupJoinRequestStatus
>;
export type GroupOutsider = GroupParticipantState['outsider'];
