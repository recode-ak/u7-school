import type { TopicOutcome } from '@u7-scl/assembly';
import type { CommunityTopics } from 'dmg-ui/chat-ui';

/** Исход создания темы: ссылка на неё или причина отказа порта. */
export type TopicCreated = TopicOutcome<string>;

/** Исход переименования или удаления темы. */
export type TopicChanged = TopicOutcome<void>;

/** Что адаптеру нужно от `CommunityTopics`. */
export type GroupTopics = Pick<CommunityTopics, 'create' | 'rename' | 'remove'>;
