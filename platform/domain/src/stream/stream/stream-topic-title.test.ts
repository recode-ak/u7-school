import { describe, expect, it } from 'bun:test';
import { StreamTopicTitle } from './stream-topic-title';

// Название темы потока в группе студентов — название потока как есть (по
// умолчанию «{модуль} - {номер}»), без даты: дата и время старта — в
// приветствии темы. У завершённого — «🏁 » в начале (пакет режет название с
// хвоста, метка должна уцелеть).

describe('StreamTopicTitle', () => {
  it('при создании: название потока как есть', () => {
    expect(StreamTopicTitle.of('Fullstack JavaScript - 10').text()).toBe(
      'Fullstack JavaScript - 10',
    );
  });

  it('завершённый поток: «🏁 » в начале', () => {
    expect(StreamTopicTitle.of('Fullstack JavaScript - 10').finished()).toBe(
      '🏁 Fullstack JavaScript - 10',
    );
  });

  it('метка не удваивается, если название потока уже начинается с «🏁 »', () => {
    expect(StreamTopicTitle.of('🏁 Поток JS-1').finished()).toBe(
      '🏁 Поток JS-1',
    );
  });
});
