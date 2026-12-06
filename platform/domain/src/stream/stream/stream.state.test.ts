import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';
import { StreamArDef } from './stream.ar';
import { MENTOR, MODULE, SCHOOL, STREAM, snapshot } from './stream.fixture';
import type { StreamState } from './stream.state';

const record = {
  uuid: STREAM,
  schoolId: SCHOOL,
  title: 'Поток JS-1',
  description: 'Основной поток',
  mentorId: MENTOR,
  moduleId: MODULE,
  startDate: Date.UTC(2026, 5, 1, 12),
  status: 'enrollment',
  contentSnapshot: snapshot,
  createdAt: Date.UTC(2026, 5, 1, 10),
};

// Фолбэк `updatedAt = createdAt` работает только в `StreamArDef.state` (D-36).
const parse = (value: unknown) => v.safeParse(StreamArDef.state, value);

const optional = {
  goal: 'Цель',
  result: 'Результат',
  rules: 'Правила',
  additional: 'Допы',
  targetAudience: 'Все',
};

const without = (key: string) => {
  const { [key]: _omitted, ...rest } = record as Record<string, unknown>;
  return rest;
};

type Row = {
  title: string;
  value: unknown;
  valid?: boolean;
  output?: (out: StreamState) => void;
  /** Первое замечание разбора — текст для человека у отказа (DOM-20). */
  issue?: string;
};

const REQUIRED = [
  'title',
  'mentorId',
  'moduleId',
  'schoolId',
  'startDate',
  'status',
  'contentSnapshot',
];

describe('StreamState — поля', () => {
  it('заголовок и описание обрезаются по краям', () => {
    const res = parse({ ...record, title: '  Поток  ', description: ' Опис ' });
    expect(res.success && [res.output.title, res.output.description]).toEqual([
      'Поток',
      'Опис',
    ]);
  });

  it.each<Row>([
    {
      title: 'принимает все необязательные поля',
      value: { ...record, ...optional, enrollmentKey: 'секрет' },
      valid: true,
      output: (out) => expect(out.enrollmentKey).toBe('секрет'),
    },
    {
      title: 'принимает без enrollmentKey — ключа в результате нет',
      value: record,
      valid: true,
      output: (out) => expect('enrollmentKey' in out).toBe(false),
    },
    ...(['enrollment', 'active', 'completed', 'archived'] as const).map(
      (status) => ({
        title: `принимает статус ${status}`,
        value: { ...record, status },
        valid: true,
      }),
    ),
    {
      title:
        'старая запись без полей темы и завершения читается: этих ключей нет',
      value: record,
      valid: true,
      output: (out) => {
        expect('completedAt' in out).toBe(false);
        expect('topic' in out).toBe(false);
        expect('topicRemovedAt' in out).toBe(false);
      },
    },
    {
      title: 'принимает завершение и тему со сроком удаления',
      value: {
        ...record,
        status: 'completed',
        completedAt: Date.UTC(2026, 5, 2),
        topic: { handle: '-100123:42', removeAt: Date.UTC(2026, 5, 9) },
      },
      valid: true,
      output: (out) =>
        expect(out.topic).toEqual({
          handle: '-100123:42',
          removeAt: Date.UTC(2026, 5, 9),
        }),
    },
    {
      title: 'принимает тему без срока: поток ещё идёт',
      value: { ...record, topic: { handle: '-100123:42' } },
      valid: true,
    },
    {
      title: 'принимает момент удаления темы вместо самой темы',
      value: {
        ...record,
        status: 'completed',
        topicRemovedAt: Date.UTC(2026, 5, 9),
      },
      valid: true,
      output: (out) => expect('topic' in out).toBe(false),
    },
    {
      title: 'отклоняет тему без handle',
      value: { ...record, topic: { removeAt: Date.UTC(2026, 5, 9) } },
    },
    {
      title: 'отклоняет пустой заголовок',
      value: { ...record, title: '   ' },
      issue: 'Название не может быть пустым',
    },
    {
      title: 'отклоняет пустое описание',
      value: { ...record, description: '' },
      issue: 'Описание не может быть пустым',
    },
    {
      title: 'отклоняет неизвестный статус',
      value: { ...record, status: 'paused' },
    },
    {
      title: 'отклоняет пустой заголовок проекта в снимке',
      value: {
        ...record,
        contentSnapshot: [{ ...snapshot[0], projectTitle: '' }],
      },
    },
    ...REQUIRED.map((key) => ({
      title: `отклоняет запись без обязательного поля ${key}`,
      value: without(key),
    })),
  ])('$title', ({ value, valid = false, output, issue }) => {
    const res = parse(value);
    expect(res.success).toBe(valid);
    if (res.success) output?.(res.output);
    else if (issue) expect(res.issues?.[0]?.message).toBe(issue);
  });
});
