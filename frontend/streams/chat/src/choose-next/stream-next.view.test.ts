import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamNextView } from './stream-next.view';

// Текст «Что дальше?» в беседе (Р-20): заголовок, строка про поток, одна
// строка-пояснение по исходу записи и, если выбор известен, подтверждение
// «Твой выбор: «…».». Регистр — «ты». Кнопки выбора и «К потоку» — действия
// экрана и автокнопка беседы, вид их не рисует. Какая строка-пояснение
// положена исходу — решает код экрана (`stream-next.scode.test.ts`), вид
// только печатает присланные поля.

const TITLE = 'Fullstack JavaScript — осень';

const ADVANCED_NOTE =
  'Модуль пройден. «Дальше» и «повторить» оставят тебя в группе студентов и после удаления темы потока, «пока не решил» — до удаления темы.';
const STUDYING_NOTE =
  'Ты ещё учишься в этом потоке — выбор появится, когда поток завершится.';

/** Непустые строки текста по данным экрана: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown>): string[] => {
  const output = StreamNextView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

const flags = { canChooseNext: false, canChooseRepeat: false };

describe('«Что дальше?» — текст беседы', () => {
  test('выпускник с выбором: заголовок, поток, пояснение исхода и «Твой выбор: «Хочу повторить».» — именно в этом порядке', () => {
    const lines = linesOf({
      streamTitle: TITLE,
      choiceNoteLabel: ADVANCED_NOTE,
      preferenceLabel: 'Хочу повторить',
      canChooseNext: true,
      canChooseRepeat: true,
    });

    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe('🤔 Что дальше?');
    expect(lines[1]).toContain(`«${TITLE}»`);
    expect(lines[2]).toBe(ADVANCED_NOTE);
    expect(lines[3]).toBe('Твой выбор: «Хочу повторить».');
  });

  test.each(['Хочу учиться дальше', 'Хочу повторить', 'Пока не решил'])(
    'строка выбора: «Твой выбор: «%s».»',
    (label) => {
      const lines = linesOf({
        streamTitle: TITLE,
        choiceNoteLabel: ADVANCED_NOTE,
        preferenceLabel: label,
        canChooseNext: true,
        canChooseRepeat: true,
      });

      expect(lines).toContain(`Твой выбор: «${label}».`);
    },
  );

  test('без подписи выбора строки «Твой выбор» нет', () => {
    const lines = linesOf({
      streamTitle: TITLE,
      noteLabel: STUDYING_NOTE,
      ...flags,
    });

    expect(lines.some((line) => line.startsWith('Твой выбор'))).toBe(false);
  });

  test.each([
    ['Ты ещё учишься в этом потоке — выбор появится, когда поток завершится.'],
    ['Ты больше не учишься в этом потоке — выбирать нечего.'],
    ['Ты не записан на этот поток — выбирать нечего.'],
  ])('строка-причина «%s» напечатана как есть', (note) => {
    const lines = linesOf({ streamTitle: TITLE, noteLabel: note, ...flags });

    expect(lines).toContain(note);
    expect(lines[0]).toBe('🤔 Что дальше?');
  });
});
