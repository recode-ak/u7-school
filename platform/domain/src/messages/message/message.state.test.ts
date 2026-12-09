import { describe, expect, test } from 'bun:test';
import * as v from 'valibot';
import { MESSAGE_TEXT_MAX_LENGTH } from './message.constants';
import { MessageState } from './message.state';

// Лимит и обязательный непробельный символ — свойство схемы текста: уровни выше его не повторяют.

const accepts = (text: string) =>
  v.safeParse(MessageState.entries.text, text).success;

describe('MessageState.text', () => {
  test.each([
    ['пустой текст — отказ', '', false],
    ['одни пробелы и переводы строк — отказ', '  \n\t ', false],
    ['один непробельный символ — ок', 'я', true],
    ['ровно предельная длина — ок', 'я'.repeat(MESSAGE_TEXT_MAX_LENGTH), true],
    [
      'на символ длиннее предела — отказ',
      'я'.repeat(MESSAGE_TEXT_MAX_LENGTH + 1),
      false,
    ],
  ])('%s', (_name, text, expected) => {
    expect(accepts(text)).toBe(expected);
  });
});
