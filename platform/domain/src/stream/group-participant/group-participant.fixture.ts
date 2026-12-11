import { T0, USER } from '../student/student.fixture';
import type { GroupParticipantState } from './group-participant.state';

/** Общие идентификаторы и состояния участника группы студентов для тестов домена. */
export {
  OTHER_USER,
  STREAM,
  T0,
  T1,
  USER,
} from '../student/student.fixture';

export const PARTICIPANT = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

type Request = NonNullable<GroupParticipantState['request']>;

/** Участник без заявки и входа в обход: `T0`, версия 0; `extra` — заявка и вход. */
export const stored = (
  extra: Partial<GroupParticipantState> = {},
): GroupParticipantState => ({
  uuid: PARTICIPANT,
  userId: USER,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

/** Заявка ждёт решения, подана в `T0`. */
export const PENDING: Request = { status: 'pending', requestedAt: T0 };

/** Заявка одобрена: сама по основанию (`basis`) или организатором (`organizer`), решена в `T0`. */
export const approvedBy = (by: 'basis' | 'organizer'): Request => ({
  status: 'approved',
  by,
  requestedAt: T0,
  decidedAt: T0,
});

/** Заявка отклонена организатором в `T0`. */
export const DECLINED: Request = {
  status: 'declined',
  requestedAt: T0,
  decidedAt: T0,
};

/** Вошёл в обход в `T0`, в списке. */
export const LISTED = { since: T0 };

/** Вошёл в обход в `T0`, исключён в `T0`. */
export const EXCLUDED = { since: T0, excludedAt: T0 };

/** Вошёл в обход в `T0`, оставлен организатором в `T0`. */
export const KEPT = { since: T0, keptAt: T0 };
