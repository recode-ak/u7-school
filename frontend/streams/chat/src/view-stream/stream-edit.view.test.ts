import { describe, expect, test } from 'bun:test';
import { StreamEditScreenDef } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamEditView } from './stream-edit.view';

// Правка потока в беседе: заголовок с названием и строки «подпись: значение» —
// что правит каждая форма. Доступность форм — код экрана
// (`stream-edit.scode.test.ts`).

const linesOf = (name: string): string[] => {
  const examples: Record<string, { data?: unknown }> =
    StreamEditScreenDef.examples;
  const output = StreamEditView.render(
    { data: examples[name]?.data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

describe('правка потока — текст беседы', () => {
  test('заголовок с потоком и три строки с подписями — именно в этом порядке', () => {
    expect(linesOf('enrolling')).toEqual([
      '✏️ Изменить поток «Fullstack JavaScript — осень»',
      'Описание: название, место, описание, цель, результат, правила, аудитория и «Дополнительно».',
      'Дата старта: пока идёт набор.',
      'Кодовое слово: пока поток идёт.',
    ]);
  });
});
