import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { HomeMenuView } from './home-menu.view';

// Текст «Главного меню» в беседе: приветствие (с именем или без), строка «что
// здесь» и — при открытой справке — блок «Что здесь есть:» по дверям вида.
// Состав дверей и их доступность — код экрана (`home-menu.scode.test.ts`).

type Door = { name: string; hint?: string };

const SCHOOL_HINT = 'Кто мы и что говорят выпускники';
const COURSES_HINT = 'Чему учат на курсах';
const SCHOOL: Door = { name: 'school', hint: SCHOOL_HINT };
const COURSES: Door = { name: 'courses', hint: COURSES_HINT };
const STUDY: Door = { name: 'study' };

/** Строки текста по виду: набор показа подставной, возможности канала не нужны. */
const textOf = (view: {
  data?: { name: string; hasStudy: boolean };
  state?: { help: boolean };
  doors?: readonly Door[];
}): string =>
  PlainText.of(
    HomeMenuView.render(
      {
        data: view.data ?? { name: 'Алия', hasStudy: false },
        state: view.state ?? { help: false },
        actions: view.doors ?? [SCHOOL, COURSES],
        locals: [{ name: 'help', hint: 'Не должно попасть в блок справки' }],
        context: { timeZone: 'Asia/Oral' },
      } as never,
      { message: (text: unknown) => text, options: [] } as never,
    ) as never,
  );

const linesOf = (text: string): string[] =>
  text.split('\n').filter((line) => line.trim() !== '');

const GREETING = 'Здесь — школа, курсы и учёба. Выбери раздел.';

describe('главное меню — приветствие', () => {
  test('имя есть — «👋 Привет, имя!», пустая строка и строка «что здесь»', () => {
    const text = textOf({ data: { name: 'Алия', hasStudy: false } });

    expect(text).toBe(`👋 Привет, Алия!\n\n${GREETING}`);
  });

  test('имени нет — «👋 Привет!» и та же строка «что здесь»', () => {
    const text = textOf({ data: { name: '', hasStudy: false } });

    expect(text).toBe(`👋 Привет!\n\n${GREETING}`);
  });
});

describe('главное меню — справка', () => {
  test('справка закрыта — блока «Что здесь есть:» нет, подсказок дверей в тексте нет', () => {
    const text = textOf({ state: { help: false } });

    expect(text).not.toContain('Что здесь есть:');
    expect(text).not.toContain(SCHOOL_HINT);
  });

  test('справка открыта — после пустой строки «Что здесь есть:» и по строке на дверь: подпись из Def, подсказка из вида', () => {
    const text = textOf({ state: { help: true } });

    expect(text).toContain(`${GREETING}\n\nЧто здесь есть:`);
    expect(linesOf(text).slice(2)).toEqual([
      'Что здесь есть:',
      `🏫 Школа — ${SCHOOL_HINT}`,
      `📖 Курсы — ${COURSES_HINT}`,
    ]);
  });

  test('дверь без подсказки — только подпись; порядок — как в виде', () => {
    const text = textOf({
      state: { help: true },
      doors: [SCHOOL, STUDY, { name: 'mentoring', hint: 'Твои потоки' }],
    });

    expect(linesOf(text).slice(3)).toEqual([
      `🏫 Школа — ${SCHOOL_HINT}`,
      '🎓 Моя учёба',
      '🛠️ Менторинг — Твои потоки',
    ]);
  });

  test('локальное действие «Помощь» в блок не попадает', () => {
    const text = textOf({ state: { help: true } });

    expect(text).not.toContain('Не должно попасть в блок справки');
    expect(text).not.toContain('Помощь');
  });
});
