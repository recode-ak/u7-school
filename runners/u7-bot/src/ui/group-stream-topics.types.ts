import type { U7App } from '@u7-scl/assembly';
import type { CommunityTopics } from 'dmg-ui/chat-ui';

/** Порт тем потоков, который привязывает слот приложения. */
export type StreamTopicsPort = Parameters<U7App['streamTopics']['bind']>[0];

/** Исход создания темы: ссылка на неё или причина отказа порта. */
export type TopicCreated = Awaited<ReturnType<StreamTopicsPort['create']>>;

/** Исход переименования или удаления темы. */
export type TopicChanged = Awaited<ReturnType<StreamTopicsPort['remove']>>;

/** Что адаптеру нужно от `CommunityTopics`. */
export type GroupTopics = Pick<CommunityTopics, 'create' | 'rename' | 'remove'>;
