import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';

/** Статус заявки на вход: ждёт решения, одобрена, отклонена. */
export const GroupJoinRequestStatus = F.picklist(
  ['pending', 'approved', 'declined'],
  'статуса заявки на вход в группу',
);

/**
 * Заявка на вход в группу студентов школы: ждёт решения, одобрена (сама по
 * основанию или организатором) либо отклонена. `by` — чьё решение одобрило
 * заявку; у ждущей и отклонённой его нет.
 */
export const GroupJoinRequestVo = v.pipe(
  v.object({
    status: GroupJoinRequestStatus,
    by: v.optional(
      F.picklist(['basis', 'organizer'], 'основания одобрения заявки'),
    ),
    requestedAt: F.timestamp('подачи заявки'),
    decidedAt: v.optional(F.timestamp('решения по заявке')),
  }),
  v.description('Заявка на вход в группу студентов школы'),
);

/**
 * Вход в группу студентов школы без основания: время входа, время
 * исключения и время решения оставить. Исключённый остаётся в записи —
 * повторный вход пишет новую дату; оставленный остаётся в записи, пока не
 * выйдет из группы.
 */
export const GroupOutsiderVo = v.pipe(
  v.object({
    since: F.timestamp('входа в группу без основания'),
    excludedAt: v.optional(F.timestamp('исключения из группы')),
    keptAt: v.optional(F.timestamp('решения организатора оставить участника')),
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
