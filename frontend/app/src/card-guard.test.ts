import { describe, expect, test } from 'bun:test';
import { CardGuard } from './card-guard';

describe('значения шагов действий', () => {
  test('значение есть — шаг получает его', () => {
    expect(CardGuard.required('курс', 'courseCard', 'карточки')).toBe('курс');
  });

  test('значения нет — ошибка кода с экраном и того, чего не хватает', () => {
    expect(() =>
      CardGuard.required(undefined, 'courseCard', 'карточки'),
    ).toThrow('courseCard: шаг действия без карточки');
  });

  test('сосед по списку есть — листание получает его идентификатор', () => {
    expect(CardGuard.neighbor('курс-2', 'courseCard')).toBe('курс-2');
  });

  test('соседа нет — ошибка кода: листание без соседа', () => {
    expect(() => CardGuard.neighbor(undefined, 'courseCard')).toThrow(
      'courseCard: листание без соседа',
    );
  });
});
