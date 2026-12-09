import { describe, expect, test } from 'bun:test';
import { SensitiveMask, toJsonSchema } from 'dmg-core';
import { MessageEvents } from './message.events';
import { MessageState } from './message.state';
import { GetMessageUcDef } from './uc/get-message.uc';
import { SendMessageUcDef } from './uc/send-message.uc';

// Личная переписка: текст скрыт в логе операций (D-86, D-117) и не попадает в событие (D-63).
const mask = new SensitiveMask();

const keysOf = (schema: Parameters<typeof toJsonSchema>[0]) =>
  Object.keys(
    (toJsonSchema(schema) as { properties?: object }).properties ?? {},
  );

describe('messages: текст сообщения помечен F.sensitive', () => {
  test.each([
    { place: 'state: text', schema: MessageState },
    { place: 'sendMessage: вход text', schema: SendMessageUcDef.input },
    { place: 'getMessage: выход text', schema: GetMessageUcDef.output },
  ])('помечено: $place', ({ schema }) => {
    expect(mask.isSensitive(schema, 'text')).toBe(true);
  });
});

describe('messages: текст не уходит в событие и ответ отправителю', () => {
  test('payload события sent — только идентификаторы, ключа text нет', () => {
    expect(keysOf(MessageEvents.sent.payload)).not.toContain('text');
  });

  test('выход sendMessage — без текста', () => {
    expect(keysOf(SendMessageUcDef.output)).not.toContain('text');
  });
});
