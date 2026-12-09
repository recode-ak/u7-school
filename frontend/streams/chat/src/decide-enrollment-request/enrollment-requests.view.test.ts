import { describe, expect, test } from 'bun:test';
import { ROW_LABEL_LIMIT } from '@u7-scl/fe-app';
import { EnrollmentRequestsView } from './enrollment-requests.view';

// Вид экрана «Заявки» в беседе: ряд листания и подпись строки (день подачи в
// зоне беседы, усечение имени). Текст экрана — снимки примеров; что в списке —
// код экрана (`enrollment-requests.scode.test.ts`).

const ROW = {
  studentId: '00000000-0000-4000-8000-0000000e0001',
  label: 'Алия — 05.10.2026',
};

const base = {
  streamTitle: 'Поток 1',
  total: 1,
  requests: [ROW],
  page: 0,
  pages: 1,
};

describe('заявки — кнопки', () => {
  test('«Пред.» и «След.» — одним рядом листания, остальные кнопки порядка Def не тронуты', () => {
    const names = ['open', 'prev', 'next', 'toStream'];
    const output = EnrollmentRequestsView.render(
      {
        data: { ...base, total: 20, pages: 3, page: 1 },
        context: { timeZone: 'Asia/Oral' },
      } as never,
      {
        message: (_text: unknown, options: unknown) => options,
        options: names.map((name) => ({ kind: 'action', name, label: name })),
      } as never,
    ) as unknown as { name: string; row?: string }[];

    expect(output.map((option) => option.name)).toEqual(names);
    const prev = output.find((option) => option.name === 'prev');
    const next = output.find((option) => option.name === 'next');
    expect(prev?.row).toBeDefined();
    expect(prev?.row).toBe(next?.row);
    expect(
      output.find((option) => option.name === 'toStream')?.row,
    ).toBeUndefined();
  });
});

describe('заявки — подпись строки', () => {
  // 20:00 UTC 5 октября — в Уральске (UTC+5) уже 01:00 6 октября.
  const AT = Date.UTC(2026, 9, 5, 20, 0);

  const rowLabelOf = (label: string, timeZone: string): string => {
    const output = EnrollmentRequestsView.render(
      {
        data: {
          ...base,
          requests: [{ studentId: ROW.studentId, label, requestedAt: AT }],
        },
        context: { timeZone },
      } as never,
      {
        message: (_text: unknown, options: unknown) => options,
        options: [
          { kind: 'row', name: 'open', value: ROW.studentId, label: 'x' },
        ],
      } as never,
    ) as unknown as { label: string }[];
    return output[0]?.label ?? '';
  };

  test('подпись — имя и день подачи в зоне беседы, а не по UTC', () => {
    expect(rowLabelOf('Алия', 'Asia/Oral')).toBe('Алия — 06.10.2026');
    expect(rowLabelOf('Алия', 'UTC')).toBe('Алия — 05.10.2026');
  });

  test('длинное имя обрезано с «…», дата целиком, подпись в пределе кнопки', () => {
    const label = rowLabelOf('Я'.repeat(100), 'Asia/Oral');

    expect([...label].length).toBe(ROW_LABEL_LIMIT);
    expect(label.endsWith('… — 06.10.2026')).toBe(true);
  });

  test('имя ровно по месту — не обрезается', () => {
    const name = 'Б'.repeat(ROW_LABEL_LIMIT - [...' — 06.10.2026'].length);
    const label = rowLabelOf(name, 'Asia/Oral');

    expect(label).toBe(`${name} — 06.10.2026`);
    expect([...label].length).toBe(ROW_LABEL_LIMIT);
  });
});
