import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { STUDENT_GROUP_KEY } from '../../student-group.const';
import { GroupParticipantArDef } from '../group-participant.ar';

/**
 * Цель реакции сообщества `decline` (В4, В11): кого убрать из ожидающих.
 * Вход — `participantId` из события `joinDeclined`; вызывается без субъекта,
 * поэтому статус проверяет сам: устаревшее событие не убирает того, чью заявку
 * уже одобрили.
 */
export const ListJoinDeclinesUcDef = UseCaseDef.define({
  name: 'listJoinDeclines',
  label: 'Кого убрать из ожидающих по отклонённой заявке',
  description:
    'Цель реакции `decline`: человек отклонённой заявки; заявка ждёт решения, одобрена или её нет — пусто.',
  type: 'query',
  aggregate: GroupParticipantArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({ participantId: F.uuid('участника группы') }),
  output: v.pipe(
    v.array(
      v.object({
        community: v.pipe(
          v.literal(STUDENT_GROUP_KEY),
          v.description('Ключ сообщества группы студентов школы'),
        ),
        person: F.uuid('убираемого из ожидающих'),
      }),
    ),
    v.description('Кого убрать: человек отклонённой заявки; иначе пусто'),
  ),
  errors: [],
});
