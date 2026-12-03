import type { Result } from 'dmg-core';

/**
 * Причина отказа порта тем: `foreign` — тема принадлежит другому чату (смена
 * группы студентов), `rejected` — пакет отказал (нет прав, форум закрыт) или
 * порт ещё не привязан, `unavailable` — мессенджер недоступен.
 */
export type TopicFailure = {
  readonly reason: 'foreign' | 'rejected' | 'unavailable';
};

/** Исход вызова порта тем: ссылка на тему или причина отказа. */
export type TopicOutcome<T> = Result<T, TopicFailure>;

/**
 * Порт тем группы студентов (Ф6, В4): создание, переименование и удаление
 * темы по непрозрачной ссылке `<chat_id>:<thread_id>`. Telegram и текущую
 * группу знает адаптер (D-63); домен и прикладной слой — только этот порт.
 */
export type StreamTopicsPort = {
  /** Создать тему с названием `title`, ответ — ссылка на неё. */
  create(title: string): Promise<TopicOutcome<string>>;

  /** Переименовать тему `topic`; то же название — успех без изменений. */
  rename(topic: string, title: string): Promise<TopicOutcome<void>>;

  /** Удалить тему `topic`; уже удалённая — успех. */
  remove(topic: string): Promise<TopicOutcome<void>>;
};
