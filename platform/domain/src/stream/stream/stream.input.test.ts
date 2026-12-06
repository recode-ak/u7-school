import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';
import { CreateStreamUcDef } from './uc/create-stream.uc';
import { EditStreamUcDef } from './uc/edit-stream.uc';

// Своя логика схем входа создания и правки: старт — момент UTC (дату и время
// по зоне школы переводит экран), место — необязательный текст, непустые
// название и описание, `null` как «очистить», слово не пустая строка. Приём `F.uuid` и `expectedVersion` —
// дело фреймворка.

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

const TITLE_EMPTY = 'Название не может быть пустым';
const DESCRIPTION_EMPTY = 'Описание не может быть пустым';
const VENUE_EMPTY = 'Место не может быть пустым';
const KEY_EMPTY = 'Кодовое слово не может быть пустым';

describe('createStream — вход', () => {
  it('момент старта принимается, место и слово необязательны', () => {
    expect(parse(CreateStreamUcDef.input, createInput).success).toBe(true);
  });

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

  it('поля темы из входа убраны: поток создаётся без них', () => {
    const entries = CreateStreamUcDef.input.entries;

    expect('completedAt' in entries).toBe(false);
    expect('topic' in entries).toBe(false);
    expect('topicRemovedAt' in entries).toBe(false);
  });

  it.each([
    ['строка дня', '2099-01-01'],
    ['дробное', 1.5],
    ['отрицательное', -1],
  ])('старт: %s — отказ схемы', (_, startDate) => {
    expect(
      parse(CreateStreamUcDef.input, { ...createInput, startDate }).success,
    ).toBe(false);
  });

  it('без старта — отказ', () => {
    const { startDate: _, ...rest } = createInput;

    expect(parse(CreateStreamUcDef.input, rest).success).toBe(false);
  });

  it.each([
    ['название', 'title', TITLE_EMPTY],
    ['описание', 'description', DESCRIPTION_EMPTY],
    ['кодовое слово', 'enrollmentKey', KEY_EMPTY],
  ])('пустое %s — отказ с человеческим текстом', (_, field, message) => {
    const value = field === 'enrollmentKey' ? '' : '  ';
    const parsed = parse(CreateStreamUcDef.input, {
      ...createInput,
      [field]: value,
    });

    expect(parsed.success).toBe(false);
    expect(parsed.issues?.[0]?.message).toBe(message);
  });
});

describe('editStream — вход', () => {
  it('одни streamId: все поля необязательны («не прислано = не менять»)', () => {
    expect(parse(EditStreamUcDef.input, editInput).success).toBe(true);
  });

  it('все десять полей и версия принимаются', () => {
    const full = {
      ...editInput,
      title: 'Название',
      description: 'Описание',
      goal: 'Цель',
      result: 'Результат',
      rules: 'Правила',
      targetAudience: 'Аудитория',
      additional: 'Дополнительно',
      startDate: Date.UTC(2099, 0, 1, 14, 0),
      venue: 'ул. Щукина, 5',
      enrollmentKey: 'слово',
      expectedVersion: 3,
    };

    expect(parse(EditStreamUcDef.input, full).success).toBe(true);
  });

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

  it.each([
    ['название', 'title', TITLE_EMPTY],
    ['описание', 'description', DESCRIPTION_EMPTY],
  ])(
    '%s: пустое и из пробелов — отказ с текстом пустоты, null — отказ без него',
    (_, field, message) => {
      for (const value of ['', '   ']) {
        const parsed = parse(EditStreamUcDef.input, {
          ...editInput,
          [field]: value,
        });
        expect(parsed.success).toBe(false);
        expect(parsed.issues?.[0]?.message).toBe(message);
      }

      const nulled = parse(EditStreamUcDef.input, {
        ...editInput,
        [field]: null,
      });
      expect(nulled.success).toBe(false);
      expect(nulled.issues?.[0]?.message).not.toBe(message);
    },
  );

  it('название обрезается по краям', () => {
    const parsed = parse(EditStreamUcDef.input, {
      ...editInput,
      title: '  Поток  ',
    });

    expect(parsed.success && (parsed.output as { title: string }).title).toBe(
      'Поток',
    );
  });

  it('слово: пустая строка — отказ с текстом (acceptsEnrollmentKey при «» ведёт себя как слово)', () => {
    const parsed = parse(EditStreamUcDef.input, {
      ...editInput,
      enrollmentKey: '',
    });

    expect(parsed.success).toBe(false);
    expect(parsed.issues?.[0]?.message).toBe(KEY_EMPTY);
  });

  it.each([
    ['строка дня', '2099-01-01'],
    ['null: старт не очищается', null],
  ])('старт: %s — отказ схемы', (_, startDate) => {
    expect(
      parse(EditStreamUcDef.input, { ...editInput, startDate }).success,
    ).toBe(false);
  });
});
