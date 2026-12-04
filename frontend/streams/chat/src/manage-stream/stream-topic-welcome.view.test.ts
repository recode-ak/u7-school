import { describe, expect, test } from 'bun:test';
import { StreamTopicWelcomeView } from './stream-topic-welcome.view';

// Приветствие в новой теме потока: его видит вся группа студентов — без
// ссылок и имён, обращение «ты» ко всем читателям. День старта приходит строкой
// школы `ГГГГ-ММ-ДД`, вид пишет `ДД.ММ.ГГГГ`; время — уже с подписью зоны.

const BASE = {
  streamTitle: 'Fullstack JavaScript - 10',
  startDay: '2026-09-01',
  startTime: '19:00 (UTC+5)',
} as const;

describe('тема потока создана — приветствие', () => {
  test('название, старт, место и назначение темы', () => {
    expect(
      StreamTopicWelcomeView.text({ ...BASE, venue: 'ул. Щукина, 5' }),
    ).toBe(
      [
        '👋 Это тема потока «Fullstack JavaScript - 10».',
        '📅 Старт: 01.09.2026 в 19:00 (UTC+5)\n📍 Место: ул. Щукина, 5',
        'Здесь — объявления ментора и общение потока. Уроки и задания — в боте.',
      ].join('\n\n'),
    );
  });

  test('места нет — строки места нет', () => {
    expect(StreamTopicWelcomeView.text(BASE)).not.toContain('📍');
  });
});
