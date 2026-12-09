import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';
import { CreateStreamUcDef } from './uc/create-stream.uc';
import { EditStreamUcDef } from './uc/edit-stream.uc';

// Своя логика схем входа создания и правки: место — необязательный текст с
// обрезкой, `null` как «очистить», кодовое слово не пустая строка. Приём
// `F.timestamp`, `F.uuid`, `expectedVersion` — дело фреймворка; непустые
// название и описание — схема `StreamState` (`stream.state.test.ts`).

const STREAM = '0b6f2c1e-8a4d-4f3b-9c2e-1d5a7b9e3f10';
const MODULE = '3f2e1d0c-9b8a-4765-8432-10fedcba9876';

const createInput = {
  title: 'Поток JS-1',
  description: 'Описание',
  moduleId: MODULE,
  startDate: Date.UTC(2099, 0, 1, 14, 0),
};
const editInput = { streamId: STREAM };

const parse = (schema: v.GenericSchema, input: unknown) =>
  v.safeParse(schema, input);

const VENUE_EMPTY = 'Место не может быть пустым';
const KEY_EMPTY = 'Кодовое слово не может быть пустым';

describe('createStream — вход', () => {
  it('место — текст: «ул. Щукина, 5» принимается, края обрезаются, пустое — отказ', () => {
    const parsed = parse(CreateStreamUcDef.input, {
      ...createInput,
      venue: '  ул. Щукина, 5  ',
    });
    expect(parsed.success && (parsed.output as { venue: string }).venue).toBe(
      'ул. Щукина, 5',
    );
    const blank = parse(CreateStreamUcDef.input, {
      ...createInput,
      venue: '  ',
    });
    expect(blank.success).toBe(false);
    expect(blank.issues?.[0]?.message).toBe(VENUE_EMPTY);
  });

  it('пустое кодовое слово — отказ с человеческим текстом', () => {
    const parsed = parse(CreateStreamUcDef.input, {
      ...createInput,
      enrollmentKey: '',
    });

    expect(parsed.success).toBe(false);
    expect(parsed.issues?.[0]?.message).toBe(KEY_EMPTY);
  });
});

describe('editStream — вход', () => {
  it.each([
    'goal',
    'result',
    'rules',
    'targetAudience',
    'additional',
    'venue',
    'enrollmentKey',
  ])('null у %s — «очистить», схема принимает', (field) => {
    expect(
      parse(EditStreamUcDef.input, { ...editInput, [field]: null }).success,
    ).toBe(true);
  });

  it.each(['title', 'description', 'startDate'])(
    '%s: null — отказ (очищаются только необязательные поля)',
    (field) => {
      expect(
        parse(EditStreamUcDef.input, { ...editInput, [field]: null }).success,
      ).toBe(false);
    },
  );

  it('слово: пустая строка — отказ с текстом (acceptsEnrollmentKey при «» ведёт себя как слово)', () => {
    const parsed = parse(EditStreamUcDef.input, {
      ...editInput,
      enrollmentKey: '',
    });

    expect(parsed.success).toBe(false);
    expect(parsed.issues?.[0]?.message).toBe(KEY_EMPTY);
  });
});
