import { describe, expect, test } from 'bun:test';
import { TOPICS } from '../questionnaire-world.test-kit';
import { PickedMarks } from './picked-marks';

// Отметки вариантов множественного вопроса: ответ копится в адресе экрана
// кодами, а не нажатиями, поэтому порядок — порядок вариантов, а не порядок
// нажатий (в `answer` уходит стабильный массив). Подпись отмеченной строки
// несёт метку «✅ », у неотмеченной — подпись варианта как есть.

const OPTIONS = TOPICS.map((option) => ({ ...option }));

describe('отметка варианта — переключение', () => {
  test('отметка встаёт по порядку вариантов, а не нажатий', () => {
    expect(PickedMarks.toggle(OPTIONS, ['ops'], 'fe')).toEqual(['fe', 'ops']);
  });

  test('повторное нажатие снимает отметку; последняя снятая — пустой выбор', () => {
    expect(PickedMarks.toggle(OPTIONS, ['fe', 'be'], 'fe')).toEqual(['be']);
    expect(PickedMarks.toggle(OPTIONS, ['be'], 'be')).toEqual([]);
  });

  test('неизвестный код игнорируется, чужой код среди отмеченных отбрасывается', () => {
    expect(PickedMarks.toggle(OPTIONS, ['be'], 'zzz')).toEqual(['be']);
    expect(PickedMarks.toggle(OPTIONS, ['zzz', 'be'], 'fe')).toEqual([
      'fe',
      'be',
    ]);
  });
});

describe('отметка варианта — подписи строк', () => {
  test('отмеченные — «✅ » перед подписью, остальные без метки; порядок вариантов', () => {
    expect(PickedMarks.rows(OPTIONS, ['ops', 'fe'])).toEqual([
      { code: 'fe', label: '✅ Фронтенд' },
      { code: 'be', label: 'Бэкенд' },
      { code: 'ops', label: '✅ DevOps' },
    ]);
  });

  test('ничего не отмечено и код не из вариантов — строки без метки', () => {
    expect(PickedMarks.rows(OPTIONS, ['zzz'])).toEqual(OPTIONS);
    expect(PickedMarks.rows(OPTIONS, [])).toEqual(OPTIONS);
  });
});
