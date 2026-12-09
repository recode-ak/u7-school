import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';
import { StreamArDef } from './stream.ar';
import { MENTOR, MODULE, SCHOOL, STREAM, snapshot } from './stream.fixture';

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

const parse = (value: unknown) => v.safeParse(StreamArDef.state, value);

describe('StreamState — поля', () => {
  it('заголовок и описание обрезаются по краям', () => {
    const res = parse({ ...record, title: '  Поток  ', description: ' Опис ' });
    expect(res.success && [res.output.title, res.output.description]).toEqual([
      'Поток',
      'Опис',
    ]);
  });

  it('принимает завершение и тему со сроком удаления', () => {
    const res = parse({
      ...record,
      status: 'completed',
      completedAt: Date.UTC(2026, 5, 2),
      topic: { handle: '-100123:42', removeAt: Date.UTC(2026, 5, 9) },
    });

    expect(res.success && res.output.topic).toEqual({
      handle: '-100123:42',
      removeAt: Date.UTC(2026, 5, 9),
    });
  });

  it('принимает момент удаления темы вместо самой темы', () => {
    const res = parse({
      ...record,
      status: 'completed',
      topicRemovedAt: Date.UTC(2026, 5, 9),
    });

    expect(res.success && 'topic' in res.output).toBe(false);
  });

  it('отклоняет тему с пустым handle', () => {
    const res = parse({ ...record, topic: { handle: '' } });

    expect(res.success).toBe(false);
    expect(res.issues?.[0]?.message).toBe(
      'Ссылка на тему не может быть пустой',
    );
  });

  it.each([
    ['пустой заголовок', { title: '   ' }, 'Название не может быть пустым'],
    ['пустое описание', { description: '' }, 'Описание не может быть пустым'],
  ])('отклоняет %s с текстом для человека (DOM-20)', (_, extra, issue) => {
    const res = parse({ ...record, ...extra });

    expect(res.success).toBe(false);
    expect(res.issues?.[0]?.message).toBe(issue);
  });

  it('отклоняет пустой заголовок проекта в снимке', () => {
    const res = parse({
      ...record,
      contentSnapshot: [{ ...snapshot[0], projectTitle: '' }],
    });

    expect(res.success).toBe(false);
  });
});
