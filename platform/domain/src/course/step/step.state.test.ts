import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';
import { StepArDef } from './step.ar';
import { FILE_ID, MODULE, STEP, T0 } from './step.fixture';

// Перенос `entity.test.ts` (StepSchema, 10) на state по Def (D-36): даты —
// числа (UTC), ISO отвергается (D-16); variant по `kind`. `FileVo` —
// локальная копия `FileMetadataSchema` (Т10).

const base = {
  uuid: STEP,
  moduleId: MODULE,
  description: 'Описание шага',
  status: 'draft',
  createdAt: T0,
};

const validFile = {
  uuid: FILE_ID,
  name: 'файл.pdf',
  mimeType: 'application/pdf',
  size: 1024,
  description: 'Описание файла',
};

// Фолбэк `updatedAt = createdAt` и `version = 0` — только в `StepArDef.state` (D-36).
const parse = (value: unknown) => v.safeParse(StepArDef.state, value);

describe('StepState — виды шага (перенос entity.test.ts)', () => {
  it('принимает code-шаг без content (так в данных у 44 шагов)', () => {
    const res = parse({ ...base, kind: 'code', code: 'x', language: 'js' });
    expect(res.success).toBe(true);
    expect(res.output).toMatchObject({ language: 'js' });
  });

  it('принимает file-шаг', () => {
    const res = parse({ ...base, kind: 'file', file: validFile });
    expect(res.success).toBe(true);
    expect(res.output).toMatchObject({ kind: 'file', file: validFile });
  });

  it('принимает file-шаг с файлом нулевого размера', () => {
    const file = { ...validFile, size: 0 };
    expect(parse({ ...base, kind: 'file', file }).success).toBe(true);
  });

  it('отклоняет code-шаг с пустым code', () => {
    expect(parse({ ...base, kind: 'code', code: '' }).success).toBe(false);
  });

  it('отклоняет file-шаг с отрицательным размером файла', () => {
    const file = { ...validFile, size: -1 };
    expect(parse({ ...base, kind: 'file', file }).success).toBe(false);
  });

  it('отклоняет file-шаг с файлом без имени или с пустым MIME', () => {
    const noName = { ...validFile, name: '  ' };
    const noMime = { ...validFile, mimeType: '' };
    expect(parse({ ...base, kind: 'file', file: noName }).success).toBe(false);
    expect(parse({ ...base, kind: 'file', file: noMime }).success).toBe(false);
  });
});

describe('StepState — общие поля', () => {
  it('отклоняет описание из пробелов (обрезка краёв)', () => {
    expect(parse({ ...base, kind: 'text', description: '   ' }).success).toBe(
      false,
    );
  });

  it('описание обрезается по краям', () => {
    const res = parse({ ...base, kind: 'text', description: ' Шаг ' });
    expect(res.output).toMatchObject({ description: 'Шаг' });
  });
});
