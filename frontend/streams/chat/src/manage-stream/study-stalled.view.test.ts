import { describe, expect, test } from 'bun:test';
import { StudyStalledView } from './study-stalled.view';

// Сообщение студенту «Учёба стоит»: называет поток (записей у человека может
// быть несколько), число дней, и предупреждает о снятии за бездействие.
// Ссылка на карточку потока — код уведомления (`study-stalled.ncode.test.ts`).

const TITLE = 'Fullstack JavaScript — осень';

describe('предупреждение о бездействии — сообщение студенту', () => {
  test('называет поток и дни: «Ты не занимаешься в потоке «…» уже N дней»', () => {
    const text = StudyStalledView.text({ days: 5, streamTitle: TITLE });

    expect(text).toContain(`Ты не занимаешься в потоке «${TITLE}» уже 5 дней`);
    expect(text).not.toContain('Ты не занимаешься уже');
  });

  test('заголовок и предупреждение о снятии прежние', () => {
    const text = StudyStalledView.text({ days: 7, streamTitle: TITLE });

    expect(text).toContain('⏳ Учёба стоит');
    expect(text).toContain(
      'Если бездействие продлится больше недели, ментор может снять тебя с учёбы за бездействие.',
    );
  });
});
