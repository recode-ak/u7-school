import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { HomeMenuView } from './home-menu.view';

// Текст «Главного меню» в беседе: приветствие (с именем или без), строка «что
// здесь», при временном имени — строка «Имя не указано …» и — при открытой
// справке — блок «Как со мной работать:» (константа вида).
// Состав дверей и их доступность — код экрана (`home-menu.scode.test.ts`).

type Door = { name: string; hint?: string };

const SCHOOL_HINT = 'Кто мы и что говорят выпускники';
const COURSES_HINT = 'Чему учат на курсах';
const SCHOOL: Door = { name: 'school', hint: SCHOOL_HINT };
const COURSES: Door = { name: 'courses', hint: COURSES_HINT };

/** Строки текста по виду: набор показа подставной, возможности канала не нужны. */
const textOf = (view: {
  data?: { name: string; hasStudy: boolean; nameMissing: boolean };
  state?: { help: boolean };
  doors?: readonly Door[];
}): string =>
  PlainText.of(
    HomeMenuView.render(
      {
        data: view.data ?? {
          name: 'Алия',
          hasStudy: false,
          nameMissing: false,
        },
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
    const text = textOf({
      data: { name: 'Алия', hasStudy: false, nameMissing: false },
    });

    expect(text).toBe(`👋 Привет, Алия!\n\n${GREETING}`);
  });

  test('имени нет — «👋 Привет!» и та же строка «что здесь»', () => {
    const text = textOf({
      data: { name: '', hasStudy: false, nameMissing: false },
    });

    expect(text).toBe(`👋 Привет!\n\n${GREETING}`);
  });
});

const MISSING_NAME = 'Имя не указано — открой «👤 Профиль» и впиши своё.';

describe('главное меню — имя не указано', () => {
  const missing = { name: '', hasStudy: false, nameMissing: true };

  test('временное имя — после строки «что здесь» пустая строка и «Имя не указано …»', () => {
    const text = textOf({ data: missing });

    expect(text).toBe(`👋 Привет!\n\n${GREETING}\n\n${MISSING_NAME}`);
  });

  test('справка открыта — «Имя не указано …» стоит до справки', () => {
    const text = textOf({ data: missing, state: { help: true } });

    expect(text).toContain(
      `${GREETING}\n\n${MISSING_NAME}\n\nКак со мной работать:`,
    );
  });
});

const HELP_BLOCK = [
  'Как со мной работать:',
  '• Кнопки под сообщением ведут по разделам, «🏠 Меню» вернёт сюда.',
  '• Прошу ввести — отвечай сообщением; «След.» — дальше, «❌ Отмена» или /cancel — прервать. Уйдёшь посреди ввода — потом предложу продолжить.',
  '• Уведомления приходят сами, кнопка в них открывает нужный экран.',
  '• /start — это меню, /link — ссылка на экран, где ты сейчас.',
  '• Кнопки старых сообщений тоже работают — ведут к ближайшему разделу.',
];

describe('главное меню — справка', () => {
  test('справка закрыта — блока «Как со мной работать:» нет', () => {
    const text = textOf({ state: { help: false } });

    expect(text).not.toContain('Как со мной работать:');
    expect(text).not.toContain('/cancel');
  });

  test('справка открыта — после строки «что здесь» пустая строка и ровно шесть строк блока по порядку', () => {
    const text = textOf({ state: { help: true } });

    expect(text).toContain(`${GREETING}\n\n${HELP_BLOCK[0]}`);
    expect(linesOf(text).slice(2)).toEqual(HELP_BLOCK);
  });

  test('подписи и подсказки дверей и локальное действие в блок не попадают', () => {
    const text = textOf({ state: { help: true } });

    expect(text).not.toContain('Что здесь есть:');
    expect(text).not.toContain(SCHOOL_HINT);
    expect(text).not.toContain(COURSES_HINT);
    expect(text).not.toContain('Школа');
    expect(text).not.toContain('Курсы');
    expect(text).not.toContain('Не должно попасть в блок справки');
  });
});
