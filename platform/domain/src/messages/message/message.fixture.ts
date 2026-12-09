import type { MessageState } from './message.state';

/** Общие идентификаторы и состояние сообщения для тестов домена. */
export const U = {
  message: '11111111-1111-4111-8111-111111111111',
  other: '22222222-2222-4222-8222-222222222222',
  alice: '44444444-4444-4444-8444-444444444444',
  bob: '55555555-5555-4555-8555-555555555555',
  carol: '66666666-6666-4666-8666-666666666666',
};

export const AT = Date.UTC(2026, 11, 9, 9, 30, 45, 123);
export const TEXT = 'Привет! Хочу спросить про твой модуль.';

/** Запись сообщения Алисы Бобу без ответа. */
export const stored = (over: Partial<MessageState> = {}): MessageState => ({
  uuid: U.message,
  fromUserId: U.alice,
  toUserId: U.bob,
  text: TEXT,
  createdAt: AT,
  updatedAt: AT,
  version: 0,
  ...over,
});
