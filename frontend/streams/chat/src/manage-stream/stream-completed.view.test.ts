import { describe, expect, test } from 'bun:test';
import { StreamCompletedView } from './stream-completed.view';

// Текст личного уведомления выпускнику «Поток завершён» (ux §4, Д-4):
// только тема и группа — получатель тот, у кого после удаления темы не
// останется основания. Вариант по дню удаления темы (есть — дата и
// исключение; нет — «до пересмотра выпускников»). Выбора «дальше/повторить» и
// приглашения в тексте нет: итог приходит отдельным сообщением `studyOutcome`;
// последняя строка называет путь — кнопку «🤔 Что дальше?» на карточке
// потока, но сама кнопки не даёт (ссылок у уведомления нет). К выпускнику — «ты».

const TITLE = 'Fullstack JavaScript — осень';
const HEAD = '🎓 Поток завершён';
const WITH_TOPIC =
  'Поток «Fullstack JavaScript — осень» завершён. 09.12.2026 тема потока удалится, и бот исключит тебя из группы студентов.';
const NO_TOPIC =
  'Поток «Fullstack JavaScript — осень» завершён. Темы потока в группе нет — в группе студентов ты останешься до пересмотра выпускников.';
const CARD_LINE =
  'Решить, что дальше, можно кнопкой «🤔 Что дальше?» на карточке потока.';

describe('поток завершён — личное уведомление', () => {
  test.each([
    [
      'тема есть — дата удаления и исключение',
      { topicRemovalDay: '2026-12-09' },
      [HEAD, WITH_TOPIC, CARD_LINE],
    ],
    ['темы нет — до пересмотра выпускников', {}, [HEAD, NO_TOPIC, CARD_LINE]],
  ])('%s — тексты ux дословно', (_, data, paragraphs) => {
    expect(StreamCompletedView.text({ streamTitle: TITLE, ...data })).toBe(
      paragraphs.join('\n\n'),
    );
  });

  test('выбора и приглашения в тексте нет: они — в итоге модуля и на экране «Что дальше?»', () => {
    const text = StreamCompletedView.text({
      streamTitle: TITLE,
      topicRemovalDay: '2026-12-09',
    });

    expect(text).not.toContain('Хочу учиться дальше');
    expect(text).not.toContain('Хочу повторить');
    expect(text).not.toContain('приглашение');
  });
});
