import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { AlumniReviewView } from './alumni-review.view';

// Текст экрана «Пересмотр выпускников» в беседе (ux Ф7 §3, П-3, П-5):
// заголовок, строки «— Имя, «Поток», выпуск дд.мм.гггг, выбор: «подпись»» в
// порядке данных (давних домен ставит первыми), пояснение внизу с числом
// месяцев «через N мес.» (сокращение — без склонения); список пуст — «✅
// Выпускников для пересмотра нет.» без пояснения. Переключатели «Отметить
// выпускника» и кнопки действий — не текст вида. Подписи вариантов, выбор и
// доступность — код экрана (`alumni-review.scode.test.ts`).

const HEAD = '🎓 Пересмотр выпускников';
const EMPTY = '✅ Выпускников для пересмотра нет.';
const note = (months: number) =>
  `«Убрать» — бот исключит из группы (если других оснований остаться нет). Вернуться можно по ссылке с заявкой. «Оставить» — бот спросит снова через ${months} мес.`;

const ID_ONE = '00000000-0000-4000-8000-0000000a0011';
const ID_TWO = '00000000-0000-4000-8000-0000000a0012';
const ID_THREE = '00000000-0000-4000-8000-0000000a0013';

/** 02.06.2026 09:35 UTC = 14:35 в зоне школы (Asia/Oral, UTC+5). */
const JUNE = Date.UTC(2026, 5, 2, 9, 35);
/** 15.03.2026 09:35 UTC — тот же день по школе. */
const MARCH = Date.UTC(2026, 2, 15, 9, 35);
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
  test('две строки: заголовок, строки по порядку данных (выбор — подписью), пояснение с числом месяцев в конце', () => {
    const lines = linesOf({
      reviewMonths: 6,
      alumni: [
        {
          userId: ID_ONE,
          name: 'Аскар Жумабаев',
          streamTitle: 'Fullstack JavaScript — осень',
          lastStudiedAt: JUNE,
          nextPreference: 'wants_next',
        },
        {
          userId: ID_TWO,
          name: 'Иван Петров',
          streamTitle: 'Fullstack JavaScript — весна',
          lastStudiedAt: MARCH,
          nextPreference: 'wants_repeat',
        },
      ],
    });

    expect(lines).toEqual([
      HEAD,
      '— Аскар Жумабаев, «Fullstack JavaScript — осень», выпуск 02.06.2026, выбор: «Хочу учиться дальше»',
      '— Иван Петров, «Fullstack JavaScript — весна», выпуск 15.03.2026, выбор: «Хочу повторить»',
      note(6),
    ]);
  });

  test('выбор «пока не решил» — своей подписью', () => {
    const lines = linesOf({
      reviewMonths: 6,
      alumni: [
        {
          userId: ID_THREE,
          name: 'Айгерим Нурлан',
          streamTitle: 'Основы',
          lastStudiedAt: JUNE,
          nextPreference: 'undecided',
        },
      ],
    });

    expect(lines[1]).toBe(
      '— Айгерим Нурлан, «Основы», выпуск 02.06.2026, выбор: «Пока не решил»',
    );
  });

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

    expect(lines.at(-1)).toBe(note(1));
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

    expect(lines[1]).toBe(
      '— без имени, «Основы», выпуск 02.06.2026, выбор: «Хочу учиться дальше»',
    );
    expect(lines.at(-1)).toBe(note(6));
  });

  test('отмеченные в выборе строки начинаются с «✅ », прочие — без отметки; отметка чужого id игнорируется', () => {
    const row = (userId: string, name: string) => ({
      userId,
      name,
      streamTitle: 'Основы',
      lastStudiedAt: JUNE,
      nextPreference: 'undecided',
    });

    const lines = linesOf(
      {
        reviewMonths: 6,
        alumni: [row(ID_ONE, 'Аскар'), row(ID_TWO, 'Иван')],
      },
      [ID_TWO, ID_THREE],
    );

    expect(lines[1]).toStartWith('— Аскар');
    expect(lines[2]).toStartWith('✅ — Иван');
  });

  test('список пуст: заголовок и «✅ Выпускников для пересмотра нет.», пояснения нет', () => {
    expect(linesOf({ reviewMonths: 6, alumni: [] })).toEqual([HEAD, EMPTY]);
  });

  test('данных нет (экран закрыт отказом) — только подпись экрана', () => {
    expect(linesOf(undefined)).toEqual(['Пересмотр выпускников']);
  });
});
