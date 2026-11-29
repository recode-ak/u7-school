import type { StudentGroupKey } from '@u7-scl/domain/stream/contract';
import type { UserCommunity } from '@u7-scl/domain/user/contract';

/**
 * Ключ домена группы сообщества: школа (`user`) или группа студентов школы
 * (`stream`).
 */
export type CommunityKey = UserCommunity | StudentGroupKey;
