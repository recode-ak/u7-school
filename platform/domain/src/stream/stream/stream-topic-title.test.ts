import { describe, expect, it } from 'bun:test';
import { LocalZone } from '@u7-scl/kernel';
import { SchoolDay } from '../school-day';
import { StreamTopicTitle } from './stream-topic-title';

// Название темы потока в группе студентов (Ф6, П-3): «{название} · {ДД.ММ.ГГГГ}»,
// у завершённого — «🏁 » в начале (пакет режет название с хвоста, метка
// должна уцелеть). День старта приходит строкой школы `ГГГГ-ММ-ДД`: зону знает
// вызывающий, класс только форматирует.

const DAY = '2026-06-01';

describe('StreamTopicTitle', () => {
  it('при создании: название потока и день старта по-русски через « · »', () => {
    expect(StreamTopicTitle.of('Поток JS-1', DAY).text()).toBe(
      'Поток JS-1 · 01.06.2026',
    );
  });

  it('завершённый поток: «🏁 » в начале, остальное прежнее', () => {
    expect(StreamTopicTitle.of('Поток JS-1', DAY).finished()).toBe(
      '🏁 Поток JS-1 · 01.06.2026',
    );
  });

  it('метка не удваивается, если название потока уже начинается с «🏁 »', () => {
    expect(StreamTopicTitle.of('🏁 Поток JS-1', DAY).finished()).toBe(
      '🏁 Поток JS-1 · 01.06.2026',
    );
  });

  it('по виду потока: день старта — день школы в её зоне', () => {
    const view = { title: 'Поток JS-1', startDate: Date.UTC(2026, 5, 1, 20) };
    const day = new SchoolDay(LocalZone.of('Asia/Oral'));
    expect(StreamTopicTitle.ofStream(view, day).text()).toBe(
      'Поток JS-1 · 02.06.2026',
    );
  });
});
