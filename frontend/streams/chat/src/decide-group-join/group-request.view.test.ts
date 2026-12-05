import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { GroupRequestView } from './group-request.view';

// Текст экрана заявки в группу студентов в беседе (ux §2): заголовок, имя и
// ник подавшего (необязательны), момент подачи по зоне школы и либо причина
// «Основания войти нет.», либо — у решённой заявки — строка итога. Кнопки
// «Принять» и «Отклонить» — действия экрана, вид их не рисует. Какая строка итога
// положена статусу — решает код экрана (`group-request.scode.test.ts`), вид только
// печатает присланные поля.

/** 02.12.2026 09:35 UTC = 14:35 в зоне школы (Asia/Oral, UTC+5). */
const REQUESTED_AT = Date.UTC(2026, 11, 2, 9, 35);

const HEAD = '🙋 Заявка в группу студентов';
const MOMENT = 'Подана: 02.12.2026, 14:35';
const REASON = 'Основания войти нет.';
const APPROVED = '✅ Заявка принята: человек в группе студентов.';
const DECLINED = '❌ Заявка отклонена: в группу человек не войдёт.';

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
  test('ждёт решения, имя и ник: заголовок, «Кто: Имя (@ник)», момент по зоне школы, причина — именно в этом порядке', () => {
    const lines = linesOf({
      name: 'Иван Петров',
      nick: 'ivan',
      requestedAt: REQUESTED_AT,
      status: 'pending',
    });

    expect(lines).toEqual([HEAD, 'Кто: Иван Петров (@ivan)', MOMENT, REASON]);
  });

  test('ника нет — имя без скобок', () => {
    const lines = linesOf({
      name: 'Иван Петров',
      requestedAt: REQUESTED_AT,
      status: 'pending',
    });

    expect(lines).toEqual([HEAD, 'Кто: Иван Петров', MOMENT, REASON]);
  });

  test('профиля нет — строки с именем нет, момент и причина на месте', () => {
    const lines = linesOf({ requestedAt: REQUESTED_AT, status: 'pending' });

    expect(lines).toEqual([HEAD, MOMENT, REASON]);
  });

  test.each([
    ['принята', 'approved', APPROVED],
    ['отклонена', 'declined', DECLINED],
  ])(
    'заявка %s: вместо причины — строка итога; «Основания войти нет.» не печатается',
    (_, status, decisionLabel) => {
      const lines = linesOf({
        name: 'Иван Петров',
        nick: 'ivan',
        requestedAt: REQUESTED_AT,
        status,
        decisionLabel,
      });

      expect(lines).toEqual([
        HEAD,
        'Кто: Иван Петров (@ivan)',
        MOMENT,
        decisionLabel,
      ]);
      expect(lines).not.toContain(REASON);
    },
  );

  test('момент — по зоне школы на границе суток: 23:30 UTC 02.12 — уже 03.12, 04:30', () => {
    const lines = linesOf({
      requestedAt: Date.UTC(2026, 11, 2, 23, 30),
      status: 'pending',
    });

    expect(lines).toContain('Подана: 03.12.2026, 04:30');
  });

  test('данных нет (экран закрыт отказом) — только подпись экрана', () => {
    expect(linesOf(undefined)).toEqual(['Заявка в группу студентов']);
  });
});
