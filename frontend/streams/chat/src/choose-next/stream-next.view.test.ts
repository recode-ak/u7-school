import { describe, expect, test } from 'bun:test';
import { PlainText } from 'dmg-ui/chat-ui';
import { StreamNextView } from './stream-next.view';

// Текст «Что дальше?» в беседе: заголовок, «Поток:», «Итог:» исхода записи
// (или строка-пояснение, когда выбирать нечего), у завершившего — что ждёт после каждой
// кнопки (подпись кнопки жирным — тире — последствие) и, если выбор известен,
// подтверждение «Твой выбор: «…».». Регистр — «ты». Кнопки выбора и «К потоку» — действия
// экрана и автокнопка беседы, вид их не рисует. Какая строка-пояснение
// положена исходу — решает код экрана (`stream-next.scode.test.ts`), вид
// только печатает присланные поля.

const TITLE = 'Fullstack JavaScript — осень';

const ADVANCED_NOTE = 'Модуль пройден.';
const NEXT_LINE =
  '🎯 Хочу учиться дальше — останешься в группе студентов; когда откроется набор на модуль «React и SPA», бот пришлёт приглашение';
const REPEAT_LINE =
  '🔁 Хочу повторить — останешься в группе студентов; когда откроется набор на этот модуль, бот пришлёт приглашение';
const UNDECIDED_LINE =
  '🤔 Пока не решил — в группе до 11.12.2026, потом тема потока удалится и бот тебя исключит; приглашений не будет — решить можно и позже — кнопкой «🤔 Что дальше?» в сообщении об итоге модуля или на карточке потока';
const NOT_ADVANCED_NOTE =
  'Модуль пройден, но не освоен — «дальше» откроется после повторного прохождения.';
const UNFINISHED_NOTE =
  'Модуль не пройден — «дальше» откроется после повторного прохождения.';
const STUDYING_NOTE =
  'Ты ещё учишься в этом потоке — выбор появится, когда поток завершится.';

/** Непустые строки текста по данным экрана: набор показа подставной, возможности канала не нужны. */
const linesOf = (data: Record<string, unknown>): string[] => {
  const output = StreamNextView.render(
    { data, context: { timeZone: 'Asia/Oral' } } as never,
    { message: (text: unknown) => text, options: [] } as never,
  );
  return PlainText.of(output as never)
    .split('\n')
    .filter((line) => line.trim() !== '');
};

const flags = { canChooseNext: false, canChooseRepeat: false };

describe('«Что дальше?» — текст беседы', () => {
  test('выпускник с выбором: заголовок, поток, исход, три последствия и «Твой выбор» — именно в этом порядке', () => {
    const lines = linesOf({
      streamTitle: TITLE,
      choiceNoteLabel: ADVANCED_NOTE,
      nextModuleTitle: 'React и SPA',
      topicRemovalDay: '2026-12-11',
      preferenceLabel: 'Хочу повторить',
      canChooseNext: true,
      canChooseRepeat: true,
    });

    expect(lines).toEqual([
      '🤔 Что дальше?',
      `Поток: «${TITLE}»`,
      `Итог: ${ADVANCED_NOTE}`,
      NEXT_LINE,
      REPEAT_LINE,
      UNDECIDED_LINE,
      'Твой выбор: «Хочу повторить».',
    ]);
  });

  test.each(['Хочу учиться дальше', 'Хочу повторить', 'Пока не решил'])(
    'строка выбора: «Твой выбор: «%s».»',
    (label) => {
      const lines = linesOf({
        streamTitle: TITLE,
        choiceNoteLabel: ADVANCED_NOTE,
        preferenceLabel: label,
        canChooseNext: true,
        canChooseRepeat: true,
      });

      expect(lines).toContain(`Твой выбор: «${label}».`);
    },
  );

  test('без подписи выбора строки «Твой выбор» нет', () => {
    const lines = linesOf({
      streamTitle: TITLE,
      noteLabel: STUDYING_NOTE,
      ...flags,
    });

    expect(lines.some((line) => line.startsWith('Твой выбор'))).toBe(false);
  });

  test.each([
    ['Ты ещё учишься в этом потоке — выбор появится, когда поток завершится.'],
    ['Ты больше не учишься в этом потоке — выбирать нечего.'],
    ['Ты не записан на этот поток — выбирать нечего.'],
  ])('строка-причина «%s» напечатана как есть', (note) => {
    const lines = linesOf({ streamTitle: TITLE, noteLabel: note, ...flags });

    expect(lines).toContain(note);
    expect(lines[0]).toBe('🤔 Что дальше?');
  });
});

describe('«Что дальше?» — что ждёт после кнопки', () => {
  const completed = {
    streamTitle: TITLE,
    choiceNoteLabel: ADVANCED_NOTE,
    canChooseNext: true,
    canChooseRepeat: true,
  };

  test('последний модуль курса: «дальше» — курс пройден, приглашать некуда', () => {
    expect(linesOf({ ...completed, isLastModule: true })).toContain(
      '🎯 Хочу учиться дальше — курс пройден: останешься в группе студентов, новый курс выбери в каталоге',
    );
  });

  test('следующий модуль не прочитан: «дальше» — без названия', () => {
    expect(linesOf(completed)).toContain(
      '🎯 Хочу учиться дальше — останешься в группе студентов; когда откроется набор на следующий модуль, бот пришлёт приглашение',
    );
  });

  test('темы нет: «не решил» — до пересмотра выпускников', () => {
    expect(linesOf(completed)).toContain(
      '🤔 Пока не решил — в группе до пересмотра выпускников; приглашений не будет — решить можно и позже — кнопкой «🤔 Что дальше?» в сообщении об итоге модуля или на карточке потока',
    );
  });

  test('не прошёл: строки «дальше» нет, «повторить» и «не решил» есть', () => {
    const lines = linesOf({
      ...completed,
      topicRemovalDay: '2026-12-11',
      canChooseNext: false,
    });

    expect(lines.some((line) => line.startsWith('🎯'))).toBe(false);
    expect(lines).toContain(REPEAT_LINE);
    expect(lines).toContain(UNDECIDED_LINE);
  });

  test.each([
    ['пройден, но не освоен', NOT_ADVANCED_NOTE],
    ['не пройден', UNFINISHED_NOTE],
  ])(
    'исход «%s»: своя подпись, две строки последствий («повторить», «не решил»), строки «дальше» нет',
    (_, note) => {
      const lines = linesOf({
        ...completed,
        choiceNoteLabel: note,
        topicRemovalDay: '2026-12-11',
        canChooseNext: false,
      });

      expect(lines).toEqual([
        '🤔 Что дальше?',
        `Поток: «${TITLE}»`,
        `Итог: ${note}`,
        REPEAT_LINE,
        UNDECIDED_LINE,
      ]);
    },
  );

  test('ещё учится: последствий нет', () => {
    const lines = linesOf({
      streamTitle: TITLE,
      noteLabel: STUDYING_NOTE,
      ...flags,
    });

    expect(lines.some((line) => line.includes(' — останешься'))).toBe(false);
  });

  test('подписи строк и кнопок — жирным, значения и последствия — обычным текстом', () => {
    const output = StreamNextView.render(
      {
        data: { ...completed, isLastModule: true },
        context: { timeZone: 'Asia/Oral' },
      } as never,
      { message: (text: unknown) => text, options: [] } as never,
    ) as unknown as readonly { text: string; styles: readonly string[] }[];
    const bold = output
      .filter((fragment) => fragment.styles.includes('bold'))
      .map((fragment) => fragment.text);

    expect(bold).toEqual([
      '🤔 Что дальше?',
      'Поток:',
      'Итог:',
      '🎯 Хочу учиться дальше',
      '🔁 Хочу повторить',
      '🤔 Пока не решил',
    ]);
  });
});

describe('«Что дальше?» — «👥 Войти в группу»', () => {
  // Адрес школы вид берёт из `groupInviteUrl`; когда он приходит (выбор
  // «дальше» или «повторить») — `stream-next.scode.test.ts`. Кнопка — ссылка,
  // не строка текста.
  const INVITE = 'https://t.me/+schoolStudentsInvite';
  const NOTE = 'Заявку в группу студентов бот одобрит сам — ждать не придётся.';
  const CHOSEN = {
    streamTitle: TITLE,
    choiceNoteLabel: ADVANCED_NOTE,
    preferenceLabel: 'Хочу учиться дальше',
    canChooseNext: true,
    canChooseRepeat: true,
  };

  type Output = {
    readonly text: never;
    readonly links?: readonly { label: string; url: string }[];
  };

  const outputOf = (data: Record<string, unknown>): Output => {
    const kit = {
      options: [],
      link: (label: string, url: string) => ({ label, url }),
      message: (
        text: never,
        _options?: unknown,
        links: readonly unknown[] = [],
      ) => ({ text, ...(links.length === 0 ? {} : { links }) }),
    };
    return StreamNextView.render(
      { data, context: { timeZone: 'Asia/Oral' } } as never,
      kit as never,
    ) as unknown as Output;
  };

  test('адрес пришёл: одна кнопка-ссылка «👥 Войти в группу» и строка про заявку отдельной строкой; адреса в тексте нет', () => {
    const output = outputOf({ ...CHOSEN, groupInviteUrl: INVITE });
    const text = PlainText.of(output.text);

    expect(output.links).toEqual([{ label: '👥 Войти в группу', url: INVITE }]);
    expect(text.split('\n')).toContain(NOTE);
    expect(text).not.toContain(INVITE);
  });

  test('адреса нет: ни кнопки (ключа links нет), ни строки про заявку', () => {
    const output = outputOf(CHOSEN);

    expect(output.links).toBeUndefined();
    expect(PlainText.of(output.text)).not.toContain('Заявку в группу');
  });
});
