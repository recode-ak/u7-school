import { describe, expect, test } from 'bun:test';
import { StreamCompletedView } from './stream-completed.view';

// Текст личного уведомления выпускнику «Поток завершён» (ux Ф6 §4, П-4):
// получатель — тот, у кого после удаления темы не останется основания. Вариант
// по дню удаления темы (есть — дата и исключение; нет — «до пересмотра
// выпускников», Ф4) и по исходу (`canChooseNext`: «дальше» только у прошедшего
// модуль). Кнопка «🤔 Что дальше?» — ссылка кода (`stream-completed.ncode.test.ts`),
// не текст. К выпускнику — «ты».

const TITLE = 'Fullstack JavaScript — осень';
const HEAD = '🎓 Поток завершён';
const WITH_TOPIC =
  'Поток «Fullstack JavaScript — осень» завершён. 09.12.2026 тема потока удалится, и бот исключит тебя из группы студентов.';
const NO_TOPIC =
  'Поток «Fullstack JavaScript — осень» завершён. Темы потока в группе нет — в группе студентов ты останешься до пересмотра выпускников.';
const CHOOSE_ADVANCED =
  'Чтобы остаться, выбери «Хочу учиться дальше» или «Хочу повторить».';
const CHOOSE_NOT_ADVANCED =
  'Чтобы остаться, выбери «Хочу повторить» — «дальше» доступно после пройденного модуля.';
const CHOOSE_ADVANCED_NO_TOPIC =
  'Чтобы остаться и после пересмотра, выбери «Хочу учиться дальше» или «Хочу повторить».';
const CHOOSE_NOT_ADVANCED_NO_TOPIC =
  'Чтобы остаться и после пересмотра, выбери «Хочу повторить» — «дальше» доступно после пройденного модуля.';

describe('поток завершён — личное уведомление', () => {
  test.each([
    [
      'тема есть, модуль пройден',
      { topicRemovalDay: '2026-12-09', canChooseNext: true },
      [HEAD, WITH_TOPIC, CHOOSE_ADVANCED],
    ],
    [
      'тема есть, модуль не пройден',
      { topicRemovalDay: '2026-12-09', canChooseNext: false },
      [HEAD, WITH_TOPIC, CHOOSE_NOT_ADVANCED],
    ],
    [
      'темы нет, модуль пройден',
      { canChooseNext: true },
      [HEAD, NO_TOPIC, CHOOSE_ADVANCED_NO_TOPIC],
    ],
    [
      'темы нет, модуль не пройден',
      { canChooseNext: false },
      [HEAD, NO_TOPIC, CHOOSE_NOT_ADVANCED_NO_TOPIC],
    ],
  ])('%s — тексты ux дословно', (_, data, paragraphs) => {
    expect(StreamCompletedView.text({ streamTitle: TITLE, ...data })).toBe(
      paragraphs.join('\n\n'),
    );
  });
});
