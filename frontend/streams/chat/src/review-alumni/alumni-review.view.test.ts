import { describe, expect, test } from 'bun:test';
import { AlumniReviewScreenDef } from '@u7-scl/ui';
import { PlainText } from 'dmg-ui/chat-ui';
import { AlumniReviewView } from './alumni-review.view';

// Вид экрана «Пересмотр выпускников» в беседе: день выпуска по зоне школы,
// срок «через N мес.» без склонения, строка без имени и вид закрытого отказом
// экрана. Текст списка (заголовок, строки, отметки ✅, пустой список) — снимки
// примеров `alumniReview`; подписи, выбор и доступность — код экрана
// (`alumni-review.scode.test.ts`).

const ID_ONE = '00000000-0000-4000-8000-0000000a0011';

/** 02.06.2026 09:35 UTC = 14:35 в зоне школы (Asia/Oral, UTC+5). */
const JUNE = Date.UTC(2026, 5, 2, 9, 35);
/** 02.06.2026 20:00 UTC = 03.06.2026 01:00 по школе: день берётся по зоне, а не по UTC. */
const LATE_EVENING = Date.UTC(2026, 5, 2, 20, 0);

/** Непустые строки текста по данным: набор показа подставной, возможности канала не нужны. */
const linesOf = (
  data: Record<string, unknown> | undefined,
  selected: readonly string[] = [],
): string[] => {
  const output = AlumniReviewView.render(
    { data, state: { selected }, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

describe('пересмотр выпускников — текст беседы', () => {
  test('день выпуска — по зоне школы: 20:00 UTC уже следующий день', () => {
    const lines = linesOf({
      reviewMonths: 6,
      alumni: [
        {
          userId: ID_ONE,
          name: 'Аскар',
          streamTitle: 'Основы',
          lastStudiedAt: LATE_EVENING,
          nextPreference: 'undecided',
        },
      ],
    });

    expect(lines[1]).toContain('выпуск 03.06.2026');
  });

  test('срок школы — в пояснении как есть, без склонения: «через 1 мес.»', () => {
    const lines = linesOf({
      reviewMonths: 1,
      alumni: [
        {
          userId: ID_ONE,
          name: 'Аскар',
          streamTitle: 'Основы',
          lastStudiedAt: JUNE,
          nextPreference: 'wants_next',
        },
      ],
    });

    expect(lines.at(-1)).toContain('через 1 мес.');
  });

  test('строка без имени: вместо имени «без имени», «undefined» нет; пояснение на месте', () => {
    const lines = linesOf({
      reviewMonths: 6,
      alumni: [
        {
          userId: ID_ONE,
          streamTitle: 'Основы',
          lastStudiedAt: JUNE,
          nextPreference: 'wants_next',
        },
      ],
    });

    expect(lines[1]).toStartWith('— без имени, «Основы»');
  });

  test('данных нет (экран закрыт отказом) — только подпись экрана', () => {
    expect(linesOf(undefined)).toEqual([AlumniReviewScreenDef.label]);
  });
});
