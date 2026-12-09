import { describe, expect, it } from 'bun:test';
import { FieldMeaning } from 'dmg-core';
import type * as v from 'valibot';
import { CreateStreamUcDef } from './uc/create-stream.uc';

// Смысл полей потока для человека (D-119): подпись и подсказка живут в
// домене один раз — в сущности — и наследуются входами. Тексты форм
// закрепляют таблицы полей в `frontend/streams/logic`; здесь — поля, которых
// форма создания не показывает (их берут из данных модуля).

const ENTRIES: Readonly<Record<string, v.GenericSchema>> =
  CreateStreamUcDef.input.entries;

const meaningOf = (name: string) =>
  new FieldMeaning(ENTRIES[name] as v.GenericSchema).toJSON();

describe('смысл входа создания: поля вне формы', () => {
  it.each(['description', 'goal'])('%s: есть подпись и подсказка', (name) => {
    const meaning = meaningOf(name);

    expect(meaning.label).toBeString();
    expect(meaning.hint).toBeString();
  });
});
