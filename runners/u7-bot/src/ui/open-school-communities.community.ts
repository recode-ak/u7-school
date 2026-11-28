import type { ChatCommunitySpec } from 'dmg-ui/chat-ui';
import { OPEN_SCHOOL_COMMUNITY } from './open-school-bot.community';
import { OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY } from './open-school-student-group.community';

/**
 * Объединённый манифест сообществ школы для графа: поставщик графа берёт один
 * манифест на приложение (ARC-16), а исполнителей в оболочке два — школьный и
 * группы студентов. Имена сигналов и реакций в объединении уникальны.
 *
 * Исполнителю он не нужен: каждая `Communities` получает свой манифест.
 */
export const OPEN_SCHOOL_COMMUNITIES: ChatCommunitySpec = {
  signals: [
    ...(OPEN_SCHOOL_COMMUNITY.signals ?? []),
    ...(OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.signals ?? []),
  ],
  reactions: [...(OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions ?? [])],
};
