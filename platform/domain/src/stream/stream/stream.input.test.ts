import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';
import { CreateStreamUcDef } from './uc/create-stream.uc';
import { EditStreamUcDef } from './uc/edit-stream.uc';

// Своя логика схем входа создания и правки (Ф2): день школы `YYYY-MM-DD` с
// проверкой календаря без зоны, непустые название и описание, `null` как
// «очистить», слово не пустая строка. Приём `F.uuid` и `expectedVersion` —
// дело фреймворка.

const STREAM = '0b6f2c1e-8a4d-4f3b-9c2e-1d5a7b9e3f10';
const MODULE = '3f2e1d0c-9b8a-4765-8432-10fedcba9876';

const createInput = {
  title: 'Поток JS-1',
  description: 'Описание',
  moduleId: MODULE,
  startDay: '2099-01-01',
};
const editInput = { streamId: STREAM };

const parse = (schema: v.GenericSchema, input: unknown) =>
  v.safeParse(schema, input);

describe('createStream — вход', () => {
  it('день школы принимается, слово необязательно', () => {
    expect(parse(CreateStreamUcDef.input, createInput).success).toBe(true);
  });

  it('поля группы, темы и момент старта из входа убраны: поток создаётся без них', () => {
    const entries = CreateStreamUcDef.input.entries;

    expect('telegramGroupId' in entries).toBe(false);
    expect('telegramGroupInvite' in entries).toBe(false);
    expect('completedAt' in entries).toBe(false);
    expect('topic' in entries).toBe(false);
    expect('topicRemovedAt' in entries).toBe(false);
    expect('startDate' in entries).toBe(false);
    expect('startDay' in entries).toBe(true);
  });

  it.each([
    ['несуществующий день', '2026-02-31'],
    ['месяц 13', '2026-13-01'],
    ['формат ДД.ММ.ГГГГ', '01.01.2099'],
    ['без нулей', '2099-1-1'],
    ['с временем', '2099-01-01T10:00'],
    ['пустая строка', ''],
  ])('день старта: %s «%s» — отказ схемы', (_, startDay) => {
    expect(
      parse(CreateStreamUcDef.input, { ...createInput, startDay }).success,
    ).toBe(false);
  });

  it('без дня старта — отказ', () => {
    const { startDay: _, ...rest } = createInput;

    expect(parse(CreateStreamUcDef.input, rest).success).toBe(false);
  });

  it('пустое название — отказ', () => {
    expect(
      parse(CreateStreamUcDef.input, { ...createInput, title: '  ' }).success,
    ).toBe(false);
  });
});

describe('editStream — вход', () => {
  it('одни streamId: все поля необязательны («не прислано = не менять»)', () => {
    expect(parse(EditStreamUcDef.input, editInput).success).toBe(true);
  });

  it('все девять полей и версия принимаются', () => {
    const full = {
      ...editInput,
      title: 'Название',
      description: 'Описание',
      goal: 'Цель',
      result: 'Результат',
      rules: 'Правила',
      targetAudience: 'Аудитория',
      additional: 'Дополнительно',
      startDay: '2099-01-01',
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
    'enrollmentKey',
  ])('null у %s — «очистить», схема принимает', (field) => {
    expect(
      parse(EditStreamUcDef.input, { ...editInput, [field]: null }).success,
    ).toBe(true);
  });

  it.each([
    ['название', 'title'],
    ['описание', 'description'],
  ])('%s: пустое и из пробелов — отказ, null — отказ', (_, field) => {
    for (const value of ['', '   ', null]) {
      expect(
        parse(EditStreamUcDef.input, { ...editInput, [field]: value }).success,
      ).toBe(false);
    }
  });

  it('название обрезается по краям', () => {
    const parsed = parse(EditStreamUcDef.input, {
      ...editInput,
      title: '  Поток  ',
    });

    expect(parsed.success && (parsed.output as { title: string }).title).toBe(
      'Поток',
    );
  });

  it('слово: пустая строка — отказ (acceptsEnrollmentKey при «» ведёт себя как слово)', () => {
    expect(
      parse(EditStreamUcDef.input, { ...editInput, enrollmentKey: '' }).success,
    ).toBe(false);
  });

  it.each([
    ['несуществующий день', '2026-02-31'],
    ['формат ДД.ММ.ГГГГ', '01.01.2099'],
    ['null: день старта не очищается', null],
  ])('день старта: %s — отказ схемы', (_, startDay) => {
    expect(
      parse(EditStreamUcDef.input, { ...editInput, startDay }).success,
    ).toBe(false);
  });
});
