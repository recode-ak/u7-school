import type { MessageState } from '@u7-scl/domain/messages';

export const IDS = {
  alice: '44444444-4444-4444-8444-444444444444',
  bob: '55555555-5555-4555-8555-555555555555',
  carol: '66666666-6666-4666-8666-666666666666',
  stranger: '77777777-7777-4777-8777-777777777777',
};

export const T0 = Date.UTC(2026, 11, 9, 10);
export const TEXT = 'Привет! Хочу спросить про твой модуль.';

/** Запись нового формата: Алиса → Бобу, без ответа. */
export function message(over: Partial<MessageState> = {}): MessageState {
  const createdAt = over.createdAt ?? T0;
  return {
    uuid: crypto.randomUUID(),
    fromUserId: IDS.alice,
    toUserId: IDS.bob,
    text: TEXT,
    createdAt,
    updatedAt: createdAt,
    version: 0,
    ...over,
  };
}
