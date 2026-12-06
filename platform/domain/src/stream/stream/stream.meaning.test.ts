import { describe, expect, it } from 'bun:test';
import { FieldMeaning, toJsonSchema } from 'dmg-core';
import type * as v from 'valibot';
import { EnrollStudentUcDef } from '../student/uc/enroll-student.uc';
import { StreamState } from './stream.state';
import { CreateStreamUcDef } from './uc/create-stream.uc';
import { EditStreamUcDef } from './uc/edit-stream.uc';

// Смысл полей потока для человека (D-119): подпись, подсказка, пример живут
// в домене один раз — в сущности — и наследуются входами. Тексты форм
// закрепляют таблицы полей в `frontend/streams/logic`; здесь — то, чего форма
// не показывает, и вид смысла в JSON Schema (MAN-03).

type Entries = Readonly<Record<string, v.GenericSchema>>;

const meaningOf = (entries: Entries, name: string) =>
  new FieldMeaning(entries[name] as v.GenericSchema).toJSON();

const STATE: Entries = StreamState.entries;
const CREATE: Entries = CreateStreamUcDef.input.entries;
const EDIT: Entries = EditStreamUcDef.input.entries;
const ENROLL: Entries = EnrollStudentUcDef.input.entries;

describe('смысл входа создания: копия смысла сущности и поля вне формы', () => {
  it('кодовое слово: смысл как у сущности, подпись есть', () => {
    const meaning = meaningOf(CREATE, 'enrollmentKey');

    expect(meaning).toEqual(meaningOf(STATE, 'enrollmentKey'));
    expect(meaning).toHaveProperty('label');
  });

  it.each([
    'description',
    'goal',
    'result',
    'rules',
    'targetAudience',
    'additional',
  ])('%s: есть подпись и подсказка', (name) => {
    const meaning = meaningOf(CREATE, name);

    expect(meaning.label).toBeString();
    expect(meaning.label).not.toBe('');
    expect(meaning.hint).toBeString();
    expect(meaning.hint).not.toBe('');
  });
});

describe('смысл в JSON Schema входа (MAN-03)', () => {
  type Property = Record<string, unknown>;
  const propertiesOf = (schema: v.GenericSchema) =>
    (toJsonSchema(schema) as { properties: Record<string, Property> })
      .properties;

  it('createStream: название — подпись, подсказка и пример; старт — пример', () => {
    const properties = propertiesOf(CreateStreamUcDef.input);

    expect(properties.title?.title).toBeString();
    expect(properties.title?.hint).toBeString();
    expect(properties.title?.examples).toBeArray();
    expect(properties.startDate?.examples).toBeArray();
  });

  it('createStream: кодовое слово — подсказка и метка sensitive, примера нет', () => {
    const key = propertiesOf(CreateStreamUcDef.input).enrollmentKey;

    expect(key?.hint).toBeString();
    expect(key?.sensitive).toBe(true);
    expect(key).not.toHaveProperty('examples');
  });

  it('editStream: подсказка места — с «Пусто — убрать»', () => {
    expect(propertiesOf(EditStreamUcDef.input).venue?.hint).toContain(
      'Пусто — убрать',
    );
  });

  it('enrollStudent: подсказка слова — текст ввода слова, метка sensitive, примера нет', () => {
    const key = propertiesOf(EnrollStudentUcDef.input).enrollmentKey;

    expect(key?.hint).toBe('Слово выдаёт ментор потока — символ в символ');
    expect(key?.sensitive).toBe(true);
    expect(key).not.toHaveProperty('examples');
  });
});
