import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { GroupRequestView } from './group-request.view';

// Текст экрана заявки в группу студентов в беседе (ux §2). Строки, их порядок
// и подпись человека держат снимки примеров; здесь — только то, чего снимок не
// различает: момент подачи по зоне школы на границе суток и закрытый отказом
// экран без данных. Какая строка итога положена статусу — решает код экрана
// (`group-request.scode.test.ts`).

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown> | undefined): string[] => {
  const output = GroupRequestView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

describe('заявка в группу студентов — текст беседы', () => {
  test('момент — по зоне школы на границе суток: 23:30 UTC 02.12 — уже 03.12, 04:30', () => {
    const lines = linesOf({
      requestedAt: Date.UTC(2026, 11, 2, 23, 30),
      status: 'pending',
    });

    expect(lines).toContain('📅 Подана: 03.12.2026, 04:30');
  });

  test('закрытый личный чат: строка «✉️» с ником — «ник в профиле», без ника — «как найдёшь в профиле»', () => {
    const base = {
      requestedAt: Date.UTC(2026, 11, 2, 9, 35),
      status: 'pending',
      directClosed: true,
    };
    const person = { uuid: 'u', name: 'Иван Петров', nameSource: 'given' };
    const closed = (applicant: Record<string, unknown>) =>
      linesOf({ ...base, applicant }).filter((line) => line.startsWith('✉️'));

    const withNick = closed({ ...person, nick: 'ivan' });
    const noNick = closed(person);

    expect(withNick).toHaveLength(1);
    expect(withNick[0]).toContain('ник в профиле');
    expect(noNick).toHaveLength(1);
    expect(noNick[0]).toContain('как найдёшь в профиле');
  });

  test('личный чат открыт, а у решённой заявки закрыт — строки «✉️» нет', () => {
    const base = { requestedAt: Date.UTC(2026, 11, 2, 9, 35) };
    const open = linesOf({ ...base, status: 'pending', directClosed: false });
    const decided = linesOf({
      ...base,
      status: 'declined',
      directClosed: true,
      decisionLabel: 'итог',
    });

    expect(open.some((line) => line.startsWith('✉️'))).toBe(false);
    expect(decided.some((line) => line.startsWith('✉️'))).toBe(false);
  });

  test('данных нет (экран закрыт отказом) — только подпись экрана', () => {
    expect(linesOf(undefined)).toEqual(['Заявка в группу студентов']);
  });
});
