import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { GroupOutsidersView } from './group-outsiders.view';

// Текст экрана «Участники без основания» в беседе (ux Ф5 §3): заголовок, строки
// «— Имя (@ник), вошёл дд.мм.гггг, чч:мм» в порядке данных (давних домен ставит
// первыми), пояснение про исключение; список пуст — «✅ Участников без основания
// нет.» без пояснения. Кнопки «🚪 Исключить: …» — действие строки, вид их не
// рисует. Подпись строки и порядок — код экрана (`group-outsiders.scode.test.ts`).

const HEAD = '🚪 Участники без основания';
const NOTE =
  'Исключение выводит из группы: вернуться человек сможет по ссылке с заявкой.';
const EMPTY = '✅ Участников без основания нет.';

const ID_ONE = '00000000-0000-4000-8000-0000000f0002';
const ID_TWO = '00000000-0000-4000-8000-0000000f0003';

/** 02.12.2026 09:35 UTC = 14:35 в зоне школы (Asia/Oral, UTC+5). */
const SINCE_ONE = Date.UTC(2026, 11, 2, 9, 35);
/** 03.12.2026 04:10 UTC = 09:10 в зоне школы. */
const SINCE_TWO = Date.UTC(2026, 11, 3, 4, 10);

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
  test('две строки: заголовок, «— Имя (@ник), вошёл …» по порядку данных, пояснение в конце', () => {
    const lines = linesOf({
      outsiders: [
        {
          participantId: ID_ONE,
          label: '🚪 Исключить: Аскар Жумабаев',
          name: 'Аскар Жумабаев',
          nick: 'askar_zh',
          since: SINCE_ONE,
        },
        {
          participantId: ID_TWO,
          label: '🚪 Исключить: Иван Петров',
          name: 'Иван Петров',
          since: SINCE_TWO,
        },
      ],
    });

    expect(lines).toEqual([
      HEAD,
      '— Аскар Жумабаев (@askar_zh), вошёл 02.12.2026, 14:35',
      '— Иван Петров, вошёл 03.12.2026, 09:10',
      NOTE,
    ]);
  });

  test('строка без имени: момент входа напечатан, «undefined» и «@» нет', () => {
    const lines = linesOf({
      outsiders: [
        {
          participantId: ID_ONE,
          label: '🚪 Исключить: без имени',
          since: SINCE_ONE,
        },
      ],
    });

    const row = lines.find((line) => line.startsWith('— '));
    expect(row).toBeDefined();
    expect(row).toEndWith('вошёл 02.12.2026, 14:35');
    expect(row).not.toContain('undefined');
    expect(row).not.toContain('@');
    expect(lines.at(-1)).toBe(NOTE);
  });

  test('список пуст: заголовок и «✅ Участников без основания нет.», пояснения про исключение нет', () => {
    expect(linesOf({ outsiders: [] })).toEqual([HEAD, EMPTY]);
  });

  test('данных нет (экран закрыт отказом) — только подпись экрана', () => {
    expect(linesOf(undefined)).toEqual(['Участники без основания']);
  });
});
