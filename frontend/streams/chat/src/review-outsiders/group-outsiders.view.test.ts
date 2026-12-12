import { describe, expect, test } from 'bun:test';
import { GroupOutsidersScreenDef } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { GroupOutsidersView } from './group-outsiders.view';

// Текст экрана «Участники без основания» в беседе (ux §3): заголовок, строки
// «— Имя (@ник), вошёл дд.мм.гггг, чч:мм»: здесь — строка без имени и вид
// закрытого отказом экрана; список, пустой список и пояснение — снимки примеров
// `groupOutsiders`. Кнопки «🚪 Исключить: …» — действие строки, вид их не рисует.
// Подпись строки и порядок — код экрана (`group-outsiders.scode.test.ts`).

/** 02.12.2026 09:35 UTC = 14:35 в зоне школы (Asia/Oral, UTC+5). */
const ID_ONE = '00000000-0000-4000-8000-0000000f0002';
const SINCE_ONE = Date.UTC(2026, 11, 2, 9, 35);

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown> | undefined): string[] => {
  const output = GroupOutsidersView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

describe('участники без основания — текст беседы', () => {
  test('строка без имени и ника: только момент входа', () => {
    const lines = linesOf({
      outsiders: [
        {
          participantId: ID_ONE,
          label: '🚪 Исключить: без имени',
          since: SINCE_ONE,
        },
      ],
    });

    expect(lines.find((line) => line.startsWith('— '))).toBe(
      '— вошёл 02.12.2026, 14:35',
    );
  });

  test('закрытый личный чат: у строки — хвост « — ✉️ бот не напишет: личный чат закрыт», у соседней с открытым — нет', () => {
    const lines = linesOf({
      outsiders: [
        {
          participantId: ID_ONE,
          label: '🚪 Исключить: Аскар',
          name: 'Аскар',
          since: SINCE_ONE,
          directClosed: true,
        },
        {
          participantId: ID_ONE,
          label: '🚪 Исключить: Иван',
          name: 'Иван',
          since: SINCE_ONE,
          directClosed: false,
        },
      ],
    });

    const rows = lines.filter((line) => line.startsWith('— '));
    expect(rows[0]).toBe(
      '— Аскар, вошёл 02.12.2026, 14:35 — ✉️ бот не напишет: личный чат закрыт',
    );
    expect(rows[1]).toBe('— Иван, вошёл 02.12.2026, 14:35');
  });

  test('данных нет (экран закрыт отказом) — только подпись экрана', () => {
    expect(linesOf(undefined)).toEqual([GroupOutsidersScreenDef.label]);
  });
});
