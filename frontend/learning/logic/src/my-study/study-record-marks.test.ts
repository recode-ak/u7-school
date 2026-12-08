import { describe, expect, test } from 'bun:test';
import type { StudentStatus } from '@u7-scl/domain/stream/contract';
import { StudyRecordMarks } from './study-record-marks';

// Подпись строки списка записей в хабе учёбы: «<значок> <название потока> ·
// <подпись статуса>» не длиннее 44 знаков, значок и подпись — свои у каждого из
// каждого статуса домена (подписи как у `StudentArDef`). Название режется по
// остаток строки, подпись статуса остаётся целой; названия потока нет —
// «Поток без названия».

const LIMIT = 44;

const MARKS: readonly [StudentStatus, string, string][] = [
  ['enrolled', '▶️', 'Зачислен'],
  ['active', '▶️', 'Учится'],
  ['advanced', '✅', 'Пройден'],
  ['not_advanced', '🟡', 'Пройден, но не освоен'],
  ['unfinished', '❌', 'Не пройден'],
  ['abandoned', '🚪', 'Ушёл'],
  ['requested', '📨', 'Заявка'],
  ['declined', '🚫', 'Заявка отклонена'],
];

describe('подпись строки списка', () => {
  test.each(MARKS)(
    'статус %s: значок «%s», подпись «%s»',
    (status, mark, text) => {
      expect(StudyRecordMarks.label(status, 'Основы JavaScript')).toBe(
        `${mark} Основы JavaScript · ${text}`,
      );
    },
  );

  test('таблица покрывает все статусы домена', () => {
    const statuses: readonly StudentStatus[] = [
      'abandoned',
      'active',
      'advanced',
      'declined',
      'enrolled',
      'not_advanced',
      'requested',
      'unfinished',
    ];

    expect(MARKS.map(([status]) => status).sort()).toEqual(
      [...statuses].sort(),
    );
  });

  test('название точно по остатку: не режется', () => {
    // 2 (значок) + 1 + 17 + 3 (« · ») + 21 («Пройден, но не освоен») = 44.
    const title = 'a'.repeat(17);

    const label = StudyRecordMarks.label('not_advanced', title);

    expect(label).toBe(`🟡 ${title} · Пройден, но не освоен`);
    expect(label.length).toBe(LIMIT);
  });

  test('название на знак длиннее остатка: режется многоточием, подпись статуса цела, строка не длиннее 44', () => {
    const label = StudyRecordMarks.label('not_advanced', 'a'.repeat(18));

    expect(label.length).toBeLessThanOrEqual(LIMIT);
    expect(label.startsWith('🟡 ')).toBe(true);
    expect(label).toContain('...');
    expect(label.endsWith(' · Пройден, но не освоен')).toBe(true);
  });

  test.each(MARKS)(
    'очень длинное название, статус %s: строка не длиннее 44, значок и подпись целы',
    (status, mark, text) => {
      const label = StudyRecordMarks.label(
        status,
        'Очень длинное название потока по программированию на JavaScript для начинающих',
      );

      expect(label.length).toBeLessThanOrEqual(LIMIT);
      expect(label.startsWith(`${mark} `)).toBe(true);
      expect(label.endsWith(` · ${text}`)).toBe(true);
      expect(label).toContain('...');
    },
  );

  test('названия потока нет: «Поток без названия»', () => {
    expect(StudyRecordMarks.label('abandoned', undefined)).toBe(
      '🚪 Поток без названия · Ушёл',
    );
  });
});
