import { describe, expect, test } from 'bun:test';
import { TopicRemovalSoonView } from './topic-removal-soon.view';

// Напоминание выпускнику за двое суток до удаления темы: получатель — тот, у
// кого после удаления не останется основания (чаще «Пока не решил»). Вариант
// по дню удаления (нет — тему сняли между событием и чтением, «скоро») и по
// исходу (`canChooseNext`: «дальше» только у прошедшего модуль). Кнопка
// «🤔 Что дальше?» — ссылка кода, не текст. К выпускнику — «ты».

const TITLE = 'Fullstack JavaScript — осень';
const HEAD = '⏳ Тема потока скоро удалится';
const WITH_DAY =
  'Тема потока «Fullstack JavaScript — осень» удалится 11.12.2026, и бот исключит тебя из группы студентов.';
const NO_DAY =
  'Тема потока «Fullstack JavaScript — осень» скоро удалится, и бот исключит тебя из группы студентов.';
const CHOOSE_ADVANCED =
  'Чтобы остаться и получить приглашение на следующий поток, выбери «Хочу учиться дальше» или «Хочу повторить».';
const CHOOSE_NOT_ADVANCED =
  'Чтобы остаться и получить приглашение на следующий поток, выбери «Хочу повторить» — «дальше» доступно только при итоге «Пройден».';

describe('тема скоро удалится — напоминание выпускнику', () => {
  test.each([
    [
      'день известен, модуль пройден',
      { topicRemovalDay: '2026-12-11', canChooseNext: true },
      [HEAD, WITH_DAY, CHOOSE_ADVANCED],
    ],
    [
      'день известен, модуль не пройден',
      { topicRemovalDay: '2026-12-11', canChooseNext: false },
      [HEAD, WITH_DAY, CHOOSE_NOT_ADVANCED],
    ],
    [
      'дня нет — «скоро»',
      { canChooseNext: true },
      [HEAD, NO_DAY, CHOOSE_ADVANCED],
    ],
  ])('%s — тексты дословно', (_, data, paragraphs) => {
    expect(TopicRemovalSoonView.text({ streamTitle: TITLE, ...data })).toBe(
      paragraphs.join('\n\n'),
    );
  });
});
