import { describe, expect, test } from 'bun:test';
import { TextBuilder } from 'dmg-ui/chat-ui';
import { ChildRows } from './child-rows';

// Номер строки в тексте — поле строки, а не порядок списка: тот же номер, что
// в подписи кнопки (`label`). Строки с пропуском номера — как после отсева.

const textOf = (rows: ChildRows): string =>
  rows
    .write(new TextBuilder())
    .build()
    .map((fragment) => fragment.text)
    .join('');

const row = (number: number, title: string) => ({
  number,
  title,
  label: `${number}. ${title}`,
  childCount: 1,
});

describe('ChildRows: номер строки — из поля', () => {
  test('проекты и уроки с пропуском номера — номера строк, а не порядок списка', () => {
    const projects = ChildRows.projects([
      { ...row(1, 'Основы'), projectId: 'p1' },
      { ...row(3, 'Финал'), projectId: 'p3' },
    ]);
    const lessons = ChildRows.lessons([{ ...row(2, 'Циклы'), lessonId: 'l2' }]);

    expect(textOf(projects)).toContain('3. Финал');
    expect(textOf(projects)).not.toContain('2. Финал');
    expect(textOf(lessons)).toContain('2. Циклы');
  });

  test('этапы — номер строки', () => {
    const stages = ChildRows.stages([{ ...row(2, 'Графы'), stage: 1 }]);

    expect(textOf(stages)).toContain('2. Графы');
  });
});
